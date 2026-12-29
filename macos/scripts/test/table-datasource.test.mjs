import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { test } from 'node:test';
import vm from 'node:vm';

const PART_PATH = path.resolve('macos/Runtime/Builtin/parts/27-table.js');

function loadTableHarness() {
  const released = [];
  const blocks = new Map();
  let nextBlockId = 1;
  let syncReturnHook = null;

  class FakeNSTableView {
    constructor() {
      this.tableColumns = [];
      this.dataSourceIds = [0, 0, 0, 0, 0, 0];
      this.failOnSetIds = false;
    }
    __syncReturn(value) {
      if (syncReturnHook) syncReturnHook(value);
    }
    __setDataSourceIds(...ids) {
      if (this.failOnSetIds) throw new Error('native setDataSourceIds failed');
      this.dataSourceIds = ids;
    }
  }

  class FakeNSOutlineView extends FakeNSTableView {
    constructor() {
      super();
      this.outlineIds = [0, 0, 0, 0, 0, 0, 0, 0, 0];
      this.failOnSetOutlineIds = false;
      this.tokens = new Map();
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
    __setOutlineDataSourceIds(...ids) {
      if (this.failOnSetOutlineIds) throw new Error('native setOutlineDataSourceIds failed');
      this.outlineIds = ids;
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
    registerBlock(fn) {
      const id = nextBlockId++;
      blocks.set(id, fn);
      return id;
    },
    releaseBlock(id) {
      released.push(id);
      blocks.delete(id);
    },
    syncReturn(value) {
      if (syncReturnHook) syncReturnHook(value);
    },
  };

  const src = fs.readFileSync(PART_PATH, 'utf8');
  const init = vm.runInContext(src, sandbox, { filename: PART_PATH });
  init(ctx);

  function callSync(id, ...args) {
    const fn = blocks.get(id);
    assert.ok(fn, `expected live block ${id}`);
    let captured;
    const prev = syncReturnHook;
    syncReturnHook = (v) => { captured = v; };
    try {
      fn(...args);
    } finally {
      syncReturnHook = prev;
    }
    return captured;
  }

  return { FakeNSTableView, FakeNSOutlineView, blocks, released, callSync };
}

test('NSTableView.setDataSource preserves prior dataSource when replacement is invalid', () => {
  const { FakeNSTableView, blocks, released, callSync } = loadTableHarness();
  const tv = new FakeNSTableView();

  tv.setDataSource({
    numberOfRows: () => 5,
    viewForColumn: (_tv, _col, row) => ({ row }),
  });

  const initialIds = [...tv.dataSourceIds];
  assert.equal(blocks.has(initialIds[0]), true);
  assert.equal(callSync(initialIds[0]), 5);

  assert.throws(() => tv.setDataSource({}), TypeError);

  assert.deepEqual(released, []);
  assert.deepEqual(tv.dataSourceIds, initialIds);
  assert.equal(blocks.has(initialIds[0]), true);
  assert.equal(callSync(initialIds[0]), 5);
  assert.deepEqual(callSync(initialIds[1], -1, 2), { row: 2 });
});

test('NSTableView.setDataSource rolls back new blocks if native attachment throws', () => {
  const { FakeNSTableView, blocks, released, callSync } = loadTableHarness();
  const tv = new FakeNSTableView();

  tv.setDataSource({
    numberOfRows: () => 3,
    viewForColumn: () => null,
  });
  const initialIds = [...tv.dataSourceIds];

  tv.failOnSetIds = true;
  assert.throws(() => tv.setDataSource({
    numberOfRows: () => 9,
    viewForColumn: () => null,
  }), /native setDataSourceIds failed/);

  assert.deepEqual(tv.dataSourceIds, initialIds);
  assert.equal(blocks.has(initialIds[0]), true);
  assert.equal(callSync(initialIds[0]), 3);
  assert.equal(released.length >= 2, true);
  assert.equal(released.includes(initialIds[0]), false);
});

test('NSOutlineView.setOutlineDataSource preserves callbacks and item tokens on invalid input', () => {
  const { FakeNSOutlineView, blocks, released, callSync } = loadTableHarness();
  const ov = new FakeNSOutlineView();
  const folder = { name: 'folder' };
  const leaf = { name: 'leaf' };

  ov.setOutlineDataSource({
    numberOfChildrenOfItem: (_ov, item) => (item === null ? 1 : 1),
    childOfItem: (_ov, _idx, item) => (item === null ? folder : leaf),
    isItemExpandable: (_ov, item) => item === folder,
    viewForColumn: (_ov, _col, item) => item,
  });

  const initialIds = [...ov.outlineIds];
  const rootToken = callSync(initialIds[1], 0, 0);
  const leafToken = callSync(initialIds[1], 0, rootToken);
  assert.equal(rootToken, 1);
  assert.equal(leafToken, 2);
  assert.equal(ov.itemAtRow(0), folder);
  assert.equal(ov.itemAtRow(1), leaf);
  assert.equal(ov.rowForItem(leaf), 1);

  assert.throws(() => ov.setOutlineDataSource({}), TypeError);

  assert.deepEqual(released, []);
  assert.deepEqual(ov.outlineIds, initialIds);
  assert.equal(blocks.has(initialIds[0]), true);
  assert.equal(ov.itemAtRow(0), folder);
  assert.equal(ov.itemAtRow(1), leaf);
  assert.equal(ov.rowForItem(leaf), 1);
  assert.equal(ov.parentForItem(leaf), folder);
  assert.equal(callSync(initialIds[2], rootToken), true);

  ov.setOutlineDataSource(null);
  assert.equal(blocks.has(initialIds[0]), false);
  assert.equal(ov.itemAtRow(0), null);
});
