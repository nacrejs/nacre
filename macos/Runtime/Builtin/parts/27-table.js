// NSTableView & NSOutlineView data source and item-token adapters on macOS.
(function (ctx) {
  'use strict';

  const { extendNativePrototype, registerBlock, releaseBlock } = ctx;

  const TableView = globalThis.NSTableView;
  const OutlineView = globalThis.NSOutlineView;

  const tvProto = TableView.prototype;
  const syncReturn = tvProto.__syncReturn;
  const setDataSourceIds = tvProto.__setDataSourceIds;
  delete tvProto.__syncReturn;
  delete tvProto.__setDataSourceIds;

  const tableRecords = new WeakMap();

  function clearBlocks(list) {
    if (!Array.isArray(list)) return;
    for (const id of list) {
      if (id > 0) releaseBlock(id);
    }
  }

  extendNativePrototype(TableView, class {
    setDataSource(dataSource) {
      const prev = tableRecords.get(this);
      if (prev) clearBlocks(prev.blockIds);
      if (dataSource == null) {
        tableRecords.delete(this);
        setDataSourceIds.call(this, 0, 0, 0, 0, 0, 0);
        return;
      }
      if (typeof dataSource !== 'object' ||
          typeof dataSource.numberOfRows !== 'function' ||
          typeof dataSource.viewForColumn !== 'function') {
        throw new TypeError(
          'NSTableView.setDataSource requires { numberOfRows, viewForColumn, ... } or null');
      }
      const tv = this;
      const numberOfRowsId = registerBlock(() => {
        syncReturn.call(tv, Number(dataSource.numberOfRows(tv)));
      });
      const viewForColumnId = registerBlock((colIdx, row) => {
        const col = colIdx >= 0 ? tv.tableColumns[colIdx] || null : null;
        syncReturn.call(tv, dataSource.viewForColumn(tv, col, row));
      });
      const rowViewId = typeof dataSource.rowView === 'function'
        ? registerBlock((row) => syncReturn.call(tv, dataSource.rowView(tv, row)))
        : 0;
      const heightOfRowId = typeof dataSource.heightOfRow === 'function'
        ? registerBlock((row) => syncReturn.call(tv, Number(dataSource.heightOfRow(tv, row))))
        : 0;
      const isGroupRowId = typeof dataSource.isGroupRow === 'function'
        ? registerBlock((row) => syncReturn.call(tv, Boolean(dataSource.isGroupRow(tv, row))))
        : 0;
      const shouldSelectRowId = typeof dataSource.shouldSelectRow === 'function'
        ? registerBlock((row) => syncReturn.call(tv, Boolean(dataSource.shouldSelectRow(tv, row))))
        : 0;

      const blockIds = [
        numberOfRowsId, viewForColumnId, rowViewId, heightOfRowId, isGroupRowId, shouldSelectRowId,
      ];
      tableRecords.set(this, { dataSource, blockIds });
      setDataSourceIds.call(this, ...blockIds);
    }
  });

  // ---- NSOutlineView ----
  const ovProto = OutlineView.prototype;
  const expandToken = ovProto.__expandItemToken;
  const collapseToken = ovProto.__collapseItemToken;
  const reloadToken = ovProto.__reloadItemToken;
  const isExpandedToken = ovProto.__isItemExpandedToken;
  const parentToken = ovProto.__parentForItemToken;
  const childIndexToken = ovProto.__childIndexForItemToken;
  const itemAtRowToken = ovProto.__itemAtRowToken;
  const rowForItemToken = ovProto.__rowForItemToken;
  const levelForItemToken = ovProto.__levelForItemToken;
  const setOutlineIds = ovProto.__setOutlineDataSourceIds;
  delete ovProto.__expandItemToken;
  delete ovProto.__collapseItemToken;
  delete ovProto.__reloadItemToken;
  delete ovProto.__isItemExpandedToken;
  delete ovProto.__parentForItemToken;
  delete ovProto.__childIndexForItemToken;
  delete ovProto.__itemAtRowToken;
  delete ovProto.__rowForItemToken;
  delete ovProto.__levelForItemToken;
  delete ovProto.__setOutlineDataSourceIds;

  const outlineRecords = new WeakMap();

  function getOutlineState(ov) {
    let st = outlineRecords.get(ov);
    if (!st) {
      st = {
        nextId: 1,
        itemToId: new Map(),
        idToItem: new Map(),
        blockIds: [],
        dataSource: null,
      };
      outlineRecords.set(ov, st);
    }
    return st;
  }

  function internItem(ov, item) {
    if (item === null || item === undefined) return 0;
    const st = getOutlineState(ov);
    let id = st.itemToId.get(item);
    if (id === undefined) {
      id = st.nextId++;
      st.itemToId.set(item, id);
      st.idToItem.set(id, item);
    }
    return id;
  }

  function itemForToken(ov, token) {
    if (!token || token <= 0) return null;
    const st = outlineRecords.get(ov);
    return st ? (st.idToItem.get(token) ?? null) : null;
  }

  extendNativePrototype(OutlineView, class {
    setOutlineDataSource(dataSource) {
      const st = getOutlineState(this);
      clearBlocks(st.blockIds);
      st.blockIds = [];
      st.itemToId.clear();
      st.idToItem.clear();
      st.nextId = 1;
      if (dataSource == null) {
        st.dataSource = null;
        setOutlineIds.call(this, 0, 0, 0, 0, 0, 0, 0, 0, 0);
        return;
      }
      if (typeof dataSource !== 'object' ||
          typeof dataSource.numberOfChildrenOfItem !== 'function' ||
          typeof dataSource.childOfItem !== 'function' ||
          typeof dataSource.isItemExpandable !== 'function' ||
          typeof dataSource.viewForColumn !== 'function') {
        throw new TypeError(
          'NSOutlineView.setOutlineDataSource requires { numberOfChildrenOfItem, childOfItem, isItemExpandable, viewForColumn, ... } or null');
      }
      const ov = this;
      const numId = registerBlock((tok) => {
        syncReturn.call(ov, Number(dataSource.numberOfChildrenOfItem(ov, itemForToken(ov, tok))));
      });
      const childId = registerBlock((index, tok) => {
        const child = dataSource.childOfItem(ov, index, itemForToken(ov, tok));
        syncReturn.call(ov, internItem(ov, child));
      });
      const expId = registerBlock((tok) => {
        syncReturn.call(ov, Boolean(dataSource.isItemExpandable(ov, itemForToken(ov, tok))));
      });
      const viewId = registerBlock((colIdx, tok) => {
        const col = colIdx >= 0 ? ov.tableColumns[colIdx] || null : null;
        syncReturn.call(ov, dataSource.viewForColumn(ov, col, itemForToken(ov, tok)));
      });
      const rowViewId = typeof dataSource.rowView === 'function'
        ? registerBlock((tok) => syncReturn.call(ov, dataSource.rowView(ov, itemForToken(ov, tok))))
        : 0;
      const heightId = typeof dataSource.heightOfRowByItem === 'function'
        ? registerBlock((tok) => syncReturn.call(ov, Number(dataSource.heightOfRowByItem(ov, itemForToken(ov, tok)))))
        : 0;
      const groupId = typeof dataSource.isGroupItem === 'function'
        ? registerBlock((tok) => syncReturn.call(ov, Boolean(dataSource.isGroupItem(ov, itemForToken(ov, tok)))))
        : 0;
      const shouldExpId = typeof dataSource.shouldExpandItem === 'function'
        ? registerBlock((tok) => syncReturn.call(ov, Boolean(dataSource.shouldExpandItem(ov, itemForToken(ov, tok)))))
        : 0;
      const shouldColId = typeof dataSource.shouldCollapseItem === 'function'
        ? registerBlock((tok) => syncReturn.call(ov, Boolean(dataSource.shouldCollapseItem(ov, itemForToken(ov, tok)))))
        : 0;

      st.dataSource = dataSource;
      st.blockIds = [numId, childId, expId, viewId, rowViewId, heightId, groupId, shouldExpId, shouldColId];
      setOutlineIds.call(this, ...st.blockIds);
    }

    expandItem(item, options) {
      expandToken.call(this, internItem(this, item), Boolean(options && options.expandChildren));
    }
    collapseItem(item, options) {
      collapseToken.call(this, internItem(this, item), Boolean(options && options.collapseChildren));
    }
    reloadItem(item, options) {
      reloadToken.call(this, internItem(this, item), Boolean(options && options.reloadChildren));
    }
    isItemExpanded(item) {
      return isExpandedToken.call(this, internItem(this, item));
    }
    parentForItem(item) {
      return itemForToken(this, parentToken.call(this, internItem(this, item)));
    }
    childIndexForItem(item) {
      return childIndexToken.call(this, internItem(this, item));
    }
    itemAtRow(row) {
      return itemForToken(this, itemAtRowToken.call(this, row));
    }
    rowForItem(item) {
      return rowForItemToken.call(this, internItem(this, item));
    }
    levelForItem(item) {
      return levelForItemToken.call(this, internItem(this, item));
    }
  });
});
