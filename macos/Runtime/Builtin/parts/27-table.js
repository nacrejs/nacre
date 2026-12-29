// NSTableView & NSOutlineView data source and item-token adapters on macOS.
(function (ctx) {
  'use strict';

  const { extendNativePrototype, registerBlock, releaseBlock, syncReturn } = ctx;

  const TableView = globalThis.NSTableView;
  const OutlineView = globalThis.NSOutlineView;

  const tvProto = TableView.prototype;
  const setDataSourceIds = tvProto.__setDataSourceIds;
  delete tvProto.__setDataSourceIds;

  function clearBlocks(list) {
    if (!Array.isArray(list)) return;
    for (const id of list) {
      if (id > 0) releaseBlock(id);
    }
  }

  /**
   * Transactionally swaps a callback-based native data source.
   * Validation, block allocation, and native attachment all complete before any
   * previous callbacks or state are replaced or released.
   */
  function swapDataSource({
    target,
    dataSource,
    requiredKeys,
    specs,
    emptyIds,
    errorMessage,
    getPreviousBlockIds,
    attachIds,
    onCommit,
    onClear,
  }) {
    if (dataSource == null) {
      const prevIds = getPreviousBlockIds();
      attachIds.apply(target, emptyIds);
      onClear();
      clearBlocks(prevIds);
      return;
    }

    if (typeof dataSource !== 'object') {
      throw new TypeError(errorMessage);
    }
    for (const key of requiredKeys) {
      if (typeof dataSource[key] !== 'function') {
        throw new TypeError(errorMessage);
      }
    }

    const allocated = [];
    const nextIds = [];
    try {
      for (const [key, makeHandler] of specs) {
        if (typeof dataSource[key] === 'function') {
          const id = registerBlock(makeHandler(dataSource));
          allocated.push(id);
          nextIds.push(id);
        } else {
          nextIds.push(0);
        }
      }
      attachIds.apply(target, nextIds);
    } catch (err) {
      clearBlocks(allocated);
      throw err;
    }

    const prevIds = getPreviousBlockIds();
    onCommit(nextIds);
    clearBlocks(prevIds);
  }

  const tableRecords = new WeakMap();
  const TABLE_REQUIRED = ['numberOfRows', 'viewForColumn'];
  const TABLE_EMPTY_IDS = [0, 0, 0, 0, 0, 0];
  const TABLE_ERROR = 'NSTableView.setDataSource requires { numberOfRows, viewForColumn, ... } or null';

  function makeTableSpecs(tv) {
    return [
      ['numberOfRows', (ds) => () => syncReturn(Number(ds.numberOfRows(tv)))],
      ['viewForColumn', (ds) => (colIdx, row) => {
        const col = colIdx >= 0 ? tv.tableColumns[colIdx] || null : null;
        syncReturn(ds.viewForColumn(tv, col, row));
      }],
      ['rowView', (ds) => (row) => syncReturn(ds.rowView(tv, row))],
      ['heightOfRow', (ds) => (row) => syncReturn(Number(ds.heightOfRow(tv, row)))],
      ['isGroupRow', (ds) => (row) => syncReturn(Boolean(ds.isGroupRow(tv, row)))],
      ['shouldSelectRow', (ds) => (row) => syncReturn(Boolean(ds.shouldSelectRow(tv, row)))],
    ];
  }

  extendNativePrototype(TableView, class {
    setDataSource(dataSource) {
      const prev = tableRecords.get(this);
      swapDataSource({
        target: this,
        dataSource,
        requiredKeys: TABLE_REQUIRED,
        specs: makeTableSpecs(this),
        emptyIds: TABLE_EMPTY_IDS,
        errorMessage: TABLE_ERROR,
        getPreviousBlockIds: () => (prev ? prev.blockIds : null),
        attachIds: setDataSourceIds,
        onClear: () => tableRecords.delete(this),
        onCommit: (blockIds) => tableRecords.set(this, { dataSource, blockIds }),
      });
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
  const OUTLINE_REQUIRED = [
    'numberOfChildrenOfItem',
    'childOfItem',
    'isItemExpandable',
    'viewForColumn',
  ];
  const OUTLINE_EMPTY_IDS = [0, 0, 0, 0, 0, 0, 0, 0, 0];
  const OUTLINE_ERROR =
    'NSOutlineView.setOutlineDataSource requires { numberOfChildrenOfItem, childOfItem, isItemExpandable, viewForColumn, ... } or null';

  function createOutlineState() {
    return {
      nextId: 1,
      itemToId: new Map(),
      idToItem: new Map(),
      blockIds: [],
      dataSource: null,
    };
  }

  function getOutlineState(ov) {
    let st = outlineRecords.get(ov);
    if (!st) {
      st = createOutlineState();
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

  function makeOutlineSpecs(ov) {
    return [
      ['numberOfChildrenOfItem', (ds) => (tok) => syncReturn(Number(ds.numberOfChildrenOfItem(ov, itemForToken(ov, tok))))],
      ['childOfItem', (ds) => (index, tok) => {
        const child = ds.childOfItem(ov, index, itemForToken(ov, tok));
        syncReturn(internItem(ov, child));
      }],
      ['isItemExpandable', (ds) => (tok) => syncReturn(Boolean(ds.isItemExpandable(ov, itemForToken(ov, tok))))],
      ['viewForColumn', (ds) => (colIdx, tok) => {
        const col = colIdx >= 0 ? ov.tableColumns[colIdx] || null : null;
        syncReturn(ds.viewForColumn(ov, col, itemForToken(ov, tok)));
      }],
      ['rowView', (ds) => (tok) => syncReturn(ds.rowView(ov, itemForToken(ov, tok)))],
      ['heightOfRowByItem', (ds) => (tok) => syncReturn(Number(ds.heightOfRowByItem(ov, itemForToken(ov, tok))))],
      ['isGroupItem', (ds) => (tok) => syncReturn(Boolean(ds.isGroupItem(ov, itemForToken(ov, tok))))],
      ['shouldExpandItem', (ds) => (tok) => syncReturn(Boolean(ds.shouldExpandItem(ov, itemForToken(ov, tok))))],
      ['shouldCollapseItem', (ds) => (tok) => syncReturn(Boolean(ds.shouldCollapseItem(ov, itemForToken(ov, tok))))],
    ];
  }

  extendNativePrototype(OutlineView, class {
    setOutlineDataSource(dataSource) {
      const prev = outlineRecords.get(this);
      swapDataSource({
        target: this,
        dataSource,
        requiredKeys: OUTLINE_REQUIRED,
        specs: makeOutlineSpecs(this),
        emptyIds: OUTLINE_EMPTY_IDS,
        errorMessage: OUTLINE_ERROR,
        getPreviousBlockIds: () => (prev ? prev.blockIds : null),
        attachIds: setOutlineIds,
        onClear: () => outlineRecords.delete(this),
        onCommit: (blockIds) => {
          const next = createOutlineState();
          next.dataSource = dataSource;
          next.blockIds = blockIds;
          outlineRecords.set(this, next);
        },
      });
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
