import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { test } from 'node:test';
import vm from 'node:vm';

const PART_PATH = path.resolve('macos/Runtime/Builtin/parts/27-table.js');

function loadTableHarness() {
  const internalEventHandlers = new Map();
  let registerBlockCalls = 0;
  let syncReturnHook = null;

  class FakeNSTableView {
    constructor() {
      this.tableColumns = [];
      this.dataSourceActive = false;
      this.failOnSetActive = false;
    }
    __setDataSourceActive(active) {
      if (this.failOnSetActive) throw new Error('native setDataSourceActive failed');
      this.dataSourceActive = active;
    }
  }

  class FakeNSOutlineView extends FakeNSTableView {
    constructor() {
      super();
      this.outlineActive = false;
      this.failOnSetOutlineActive = false;
    }
    __expandItemToken() {}
    __collapseItemToken() {}
    __reloadItemToken() {}
    __isItemExpandedToken() { return false; }
    __parentForItemToken(id) { return id === 2 ? 1 : 0; }
    __childIndexForItemToken() { return 0; }
    __itemAtRowToken(row) { return row === 0 ? 1 : row === 1 ? 2 : 0; }
    __rowForItemToken(id) { return id === 1 ? 0 : id === 2 ? 1 : -1; }
    __levelForItemToken() { return 0; }
    __setOutlineDataSourceActive(active) {
      if (this.failOnSetOutlineActive) throw new Error('native setOutlineDataSourceActive failed');
      this.outlineActive = active;
    }
  }

  const sandbox = {
    NSTableView: FakeNSTableView,
    NSOutlineView: FakeNSOutlineView,
    WeakMap,
    Map,
    Array,
    Number,
    Boolean,
    TypeError,
    Error,
    Object,
  };
  vm.createContext(sandbox);

  const ctx = {
    extendNativePrototype(Cls, Extension) {
      const descs = Object.getOwnPropertyDescriptors(Extension.prototype);
      delete descs.constructor;
      Object.defineProperties(Cls.prototype, descs);
    },
    internalEventHandlers,
    registerBlock() {
      registerBlockCalls++;
      throw new Error('registerBlock must not be used for table/outline data sources');
    },
    releaseBlock() {
      throw new Error('releaseBlock must not be used for table/outline data sources');
    },
    syncReturn(value) {
      if (syncReturnHook) syncReturnHook(value);
    },
  };

  const src = fs.readFileSync(PART_PATH, 'utf8');
  const init = vm.runInContext(src, sandbox, { filename: PART_PATH });
  init(ctx);

  function callTableOp(target, eventType, payload) {
    const fn = internalEventHandlers.get(eventType);
    assert.ok(fn, `expected ${eventType} handler`);
    let captured;
    const prev = syncReturnHook;
    syncReturnHook = (v) => { captured = v; };
    try {
      fn(target, payload);
    } finally {
      syncReturnHook = prev;
    }
    return captured;
  }

  return {
    FakeNSTableView,
    FakeNSOutlineView,
    callTableOp,
    get registerBlockCalls() { return registerBlockCalls; },
  };
}

test('NSTableView.setDataSource preserves prior dataSource when replacement is invalid', () => {
  const { FakeNSTableView, callTableOp, registerBlockCalls } = loadTableHarness();
  const tv = new FakeNSTableView();

  tv.setDataSource({
    numberOfRows: () => 5,
    viewForColumn: (_tv, _col, row) => ({ row }),
  });

  assert.equal(registerBlockCalls, 0);
  assert.equal(tv.dataSourceActive, true);
  assert.equal(callTableOp(tv, '@tableds', { op: 'numberOfRows' }), 5);

  assert.throws(() => tv.setDataSource({}), TypeError);

  assert.equal(tv.dataSourceActive, true);
  assert.equal(callTableOp(tv, '@tableds', { op: 'numberOfRows' }), 5);
  assert.deepEqual(callTableOp(tv, '@tableds', { op: 'viewForColumn', col: -1, row: 2 }), { row: 2 });
  // Optional callback not provided yields undefined so native falls back cleanly.
  assert.equal(callTableOp(tv, '@tableds', { op: 'shouldSelectRow', row: 0 }), undefined);
});

test('NSTableView.setDataSource keeps old dataSource intact if native activation throws', () => {
  const { FakeNSTableView, callTableOp } = loadTableHarness();
  const tv = new FakeNSTableView();

  tv.setDataSource({
    numberOfRows: () => 3,
    viewForColumn: () => null,
  });

  tv.failOnSetActive = true;
  assert.throws(() => tv.setDataSource({
    numberOfRows: () => 9,
    viewForColumn: () => null,
  }), /native setDataSourceActive failed/);

  tv.failOnSetActive = false;
  assert.equal(tv.dataSourceActive, true);
  assert.equal(callTableOp(tv, '@tableds', { op: 'numberOfRows' }), 3);
});

test('NSOutlineView.setOutlineDataSource preserves callbacks and item tokens on invalid input', () => {
  const { FakeNSOutlineView, callTableOp, registerBlockCalls } = loadTableHarness();
  const ov = new FakeNSOutlineView();
  const folder = { name: 'folder' };
  const leaf = { name: 'leaf' };

  ov.setOutlineDataSource({
    numberOfChildrenOfItem: (_ov, item) => (item === null ? 1 : 1),
    childOfItem: (_ov, _idx, item) => (item === null ? folder : leaf),
    isItemExpandable: (_ov, item) => item === folder,
    viewForColumn: (_ov, _col, item) => item,
  });

  assert.equal(registerBlockCalls, 0);
  const rootToken = callTableOp(ov, '@outlineds', { op: 'childOfItem', index: 0, item: 0 });
  const leafToken = callTableOp(ov, '@outlineds', { op: 'childOfItem', index: 0, item: rootToken });
  assert.equal(rootToken, 1);
  assert.equal(leafToken, 2);
  assert.equal(ov.itemAtRow(0), folder);
  assert.equal(ov.itemAtRow(1), leaf);
  assert.equal(ov.rowForItem(leaf), 1);

  assert.throws(() => ov.setOutlineDataSource({}), TypeError);

  assert.equal(ov.outlineActive, true);
  assert.equal(ov.itemAtRow(0), folder);
  assert.equal(ov.itemAtRow(1), leaf);
  assert.equal(ov.rowForItem(leaf), 1);
  assert.equal(ov.parentForItem(leaf), folder);
  assert.equal(callTableOp(ov, '@outlineds', { op: 'isItemExpandable', item: rootToken }), true);

  ov.setOutlineDataSource(null);
  assert.equal(ov.outlineActive, false);
  assert.equal(ov.itemAtRow(0), null);
  assert.equal(callTableOp(ov, '@outlineds', { op: 'numberOfChildrenOfItem', item: 0 }), undefined);
});

test('abandoned NSTableView and NSOutlineView (including cyclic closures) are collected immediately without FinalizationRegistry', () => {
  const probeScript = `
    import assert from 'node:assert/strict';
    import fs from 'node:fs';
    import vm from 'node:vm';

    const partPath = ${JSON.stringify(PART_PATH)};
    const internalEventHandlers = new Map();
    let syncReturnHook = null;

    class FakeNSTableView {
      constructor() { this.tableColumns = []; this.dataSourceActive = false; }
      __setDataSourceActive(active) { this.dataSourceActive = active; }
    }
    class FakeNSOutlineView extends FakeNSTableView {
      constructor() { super(); this.outlineActive = false; }
      __expandItemToken() {}
      __collapseItemToken() {}
      __reloadItemToken() {}
      __isItemExpandedToken() { return false; }
      __parentForItemToken() { return 0; }
      __childIndexForItemToken() { return 0; }
      __itemAtRowToken() { return 0; }
      __rowForItemToken() { return -1; }
      __levelForItemToken() { return 0; }
      __setOutlineDataSourceActive(active) { this.outlineActive = active; }
    }

    // Intentionally omit FinalizationRegistry and registerBlock to verify zero reliance on them.
    const sandbox = {
      NSTableView: FakeNSTableView,
      NSOutlineView: FakeNSOutlineView,
      WeakMap,
      Map,
      Array,
      Number,
      Boolean,
      TypeError,
      Error,
      Object,
    };
    vm.createContext(sandbox);
    const ctx = {
      extendNativePrototype(Cls, Extension) {
        const descs = Object.getOwnPropertyDescriptors(Extension.prototype);
        delete descs.constructor;
        Object.defineProperties(Cls.prototype, descs);
      },
      internalEventHandlers,
      syncReturn(value) {
        if (syncReturnHook) syncReturnHook(value);
      },
    };
    vm.runInContext(fs.readFileSync(partPath, 'utf8'), sandbox, { filename: partPath })(ctx);

    function callOp(target, type, payload) {
      let captured;
      const prev = syncReturnHook;
      syncReturnHook = (v) => { captured = v; };
      try { internalEventHandlers.get(type)(target, payload); } finally { syncReturnHook = prev; }
      return captured;
    }

    let tvRef;
    let dsRef;
    let ovRef;
    (() => {
      const deadTv = new FakeNSTableView();
      const deadDs = {
        // Explicit cycle capturing deadTv inside callback closure:
        numberOfRows: () => deadTv.tableColumns.length + 4,
        viewForColumn: () => null,
      };
      deadTv.setDataSource(deadDs);

      const deadOv = new FakeNSOutlineView();
      deadOv.setOutlineDataSource({
        numberOfChildrenOfItem: () => deadOv.tableColumns.length + 2,
        childOfItem: () => ({ id: 'x' }),
        isItemExpandable: () => false,
        viewForColumn: () => null,
      });
      tvRef = new WeakRef(deadTv);
      dsRef = new WeakRef(deadDs);
      ovRef = new WeakRef(deadOv);
    })();

    const mountedTv = new FakeNSTableView();
    mountedTv.setDataSource({
      numberOfRows: () => 7,
      viewForColumn: (_tv, _col, row) => ({ row }),
    });

    // Yield one turn so V8 clears WeakRef KeepDuringJob, then a single GC pass collects all.
    await new Promise((r) => setTimeout(r, 0));
    globalThis.gc();

    assert.equal(tvRef.deref(), undefined, 'abandoned NSTableView must be collected on single GC');
    assert.equal(dsRef.deref(), undefined, 'cyclic dataSource must be collected along with view');
    assert.equal(ovRef.deref(), undefined, 'abandoned NSOutlineView must be collected on single GC');

    assert.equal(callOp(mountedTv, '@tableds', { op: 'numberOfRows' }), 7);
    assert.deepEqual(callOp(mountedTv, '@tableds', { op: 'viewForColumn', col: -1, row: 3 }), { row: 3 });
  `;

  const res = spawnSync(process.execPath, ['--expose-gc', '--input-type=module', '-e', probeScript], {
    encoding: 'utf8',
  });
  assert.equal(res.status, 0, res.stderr || res.stdout);
});
