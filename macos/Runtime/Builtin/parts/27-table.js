// NSTableView & NSOutlineView data source and item-token adapters on macOS.
(function (ctx) {
  'use strict';

  const { extendNativePrototype, internalEventHandlers, syncReturn } = ctx;

  const TableView = globalThis.NSTableView;
  const OutlineView = globalThis.NSOutlineView;

  const tvProto = TableView.prototype;
  const setDataSourceActive = tvProto.__setDataSourceActive;
  delete tvProto.__setDataSourceActive;

  /**
   * Dispatches synchronous data-source callbacks directly against the view's WeakMap entry,
   * avoiding any global callback table so abandoned views collect naturally.
   */
  function registerDataSourceDispatcher(eventType, records, ops) {
    internalEventHandlers.set(eventType, function (view, payload) {
      const entry = records.get(view);
      const op = payload && payload.op;
      const fn = op ? ops[op] : undefined;
      if (!entry || !entry.dataSource || !fn || typeof entry.dataSource[op] !== 'function') {
        syncReturn(undefined);
        return;
      }
      fn(view, entry.dataSource, payload, entry);
    });
  }

  function swapDataSource({
    target,
    dataSource,
    requiredKeys,
    errorMessage,
    records,
    setActive,
    buildEntry,
  }) {
    if (dataSource == null) {
      setActive.call(target, false);
      records.delete(target);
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

    const nextEntry = buildEntry(dataSource);
    setActive.call(target, true);
    records.set(target, nextEntry);
  }

  const tableRecords = new WeakMap();
  const TABLE_REQUIRED = ['numberOfRows', 'viewForColumn'];
  const TABLE_ERROR = 'NSTableView.setDataSource requires { numberOfRows, viewForColumn, ... } or null';

  registerDataSourceDispatcher('@tableds', tableRecords, {
    numberOfRows: (tv, ds) => syncReturn(Number(ds.numberOfRows(tv))),
    viewForColumn: (tv, ds, p) => {
      const col = p.col >= 0 ? tv.tableColumns[p.col] || null : null;
      syncReturn(ds.viewForColumn(tv, col, p.row));
    },
    rowView: (tv, ds, p) => syncReturn(ds.rowView(tv, p.row)),
    heightOfRow: (tv, ds, p) => syncReturn(Number(ds.heightOfRow(tv, p.row))),
    isGroupRow: (tv, ds, p) => syncReturn(Boolean(ds.isGroupRow(tv, p.row))),
    shouldSelectRow: (tv, ds, p) => syncReturn(Boolean(ds.shouldSelectRow(tv, p.row))),
  });

  extendNativePrototype(TableView, class {
    setDataSource(dataSource) {
      swapDataSource({
        target: this,
        dataSource,
        requiredKeys: TABLE_REQUIRED,
        errorMessage: TABLE_ERROR,
        records: tableRecords,
        setActive: setDataSourceActive,
        buildEntry: (ds) => ({ dataSource: ds }),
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
  const setOutlineActive = ovProto.__setOutlineDataSourceActive;
  delete ovProto.__expandItemToken;
  delete ovProto.__collapseItemToken;
  delete ovProto.__reloadItemToken;
  delete ovProto.__isItemExpandedToken;
  delete ovProto.__parentForItemToken;
  delete ovProto.__childIndexForItemToken;
  delete ovProto.__itemAtRowToken;
  delete ovProto.__rowForItemToken;
  delete ovProto.__levelForItemToken;
  delete ovProto.__setOutlineDataSourceActive;

  const outlineRecords = new WeakMap();
  const OUTLINE_REQUIRED = [
    'numberOfChildrenOfItem',
    'childOfItem',
    'isItemExpandable',
    'viewForColumn',
  ];
  const OUTLINE_ERROR =
    'NSOutlineView.setOutlineDataSource requires { numberOfChildrenOfItem, childOfItem, isItemExpandable, viewForColumn, ... } or null';

  function createOutlineState(dataSource = null) {
    return {
      nextId: 1,
      itemToId: new Map(),
      idToItem: new Map(),
      dataSource,
    };
  }

  function getOutlineState(ov) {
    let st = outlineRecords.get(ov);
    if (!st) {
      st = createOutlineState(null);
      outlineRecords.set(ov, st);
    }
    return st;
  }

  function internItemInState(st, item) {
    if (item === null || item === undefined) return 0;
    let id = st.itemToId.get(item);
    if (id === undefined) {
      id = st.nextId++;
      st.itemToId.set(item, id);
      st.idToItem.set(id, item);
    }
    return id;
  }

  function itemForTokenInState(st, token) {
    if (!st || !token || token <= 0) return null;
    return st.idToItem.get(token) ?? null;
  }

  function internItem(ov, item) {
    if (item === null || item === undefined) return 0;
    return internItemInState(getOutlineState(ov), item);
  }

  function itemForToken(ov, token) {
    if (!token || token <= 0) return null;
    return itemForTokenInState(outlineRecords.get(ov), token);
  }

  registerDataSourceDispatcher('@outlineds', outlineRecords, {
    numberOfChildrenOfItem: (ov, ds, p, st) =>
      syncReturn(Number(ds.numberOfChildrenOfItem(ov, itemForTokenInState(st, p.item)))),
    childOfItem: (ov, ds, p, st) => {
      const child = ds.childOfItem(ov, p.index, itemForTokenInState(st, p.item));
      syncReturn(internItemInState(st, child));
    },
    isItemExpandable: (ov, ds, p, st) =>
      syncReturn(Boolean(ds.isItemExpandable(ov, itemForTokenInState(st, p.item)))),
    viewForColumn: (ov, ds, p, st) => {
      const col = p.col >= 0 ? ov.tableColumns[p.col] || null : null;
      syncReturn(ds.viewForColumn(ov, col, itemForTokenInState(st, p.item)));
    },
    rowView: (ov, ds, p, st) => syncReturn(ds.rowView(ov, itemForTokenInState(st, p.item))),
    heightOfRowByItem: (ov, ds, p, st) =>
      syncReturn(Number(ds.heightOfRowByItem(ov, itemForTokenInState(st, p.item)))),
    isGroupItem: (ov, ds, p, st) =>
      syncReturn(Boolean(ds.isGroupItem(ov, itemForTokenInState(st, p.item)))),
    shouldExpandItem: (ov, ds, p, st) =>
      syncReturn(Boolean(ds.shouldExpandItem(ov, itemForTokenInState(st, p.item)))),
    shouldCollapseItem: (ov, ds, p, st) =>
      syncReturn(Boolean(ds.shouldCollapseItem(ov, itemForTokenInState(st, p.item)))),
  });

  extendNativePrototype(OutlineView, class {
    setOutlineDataSource(dataSource) {
      swapDataSource({
        target: this,
        dataSource,
        requiredKeys: OUTLINE_REQUIRED,
        errorMessage: OUTLINE_ERROR,
        records: outlineRecords,
        setActive: setOutlineActive,
        buildEntry: (ds) => createOutlineState(ds),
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
