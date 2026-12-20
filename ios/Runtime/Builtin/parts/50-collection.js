// Thin JS wrapper for NSIndexPath struct, UICollectionViewItemEvent converter, registerClass,
// and UICollectionViewDiffableDataSource cellProvider / Promise completion.
// Native classes are registered in NacreCollectionGen.mm / NacreCollectionBridge.mm.
//
// This is one part of the built-in script: the whole file is a single function expression. The
// runtime compiles and runs the parts in file-name order, then calls each resulting function once
// with the shared ctx.
(function (ctx) {
  'use strict';

  const {
    define,
    describeValue,
    eventFieldConverters,
    extendNativePrototype,
    has,
    internalEventHandlers,
    registerBlock,
    releaseBlock,
    toBoolean,
    toInteger,
    toText,
  } = ctx;

  // ---- NSIndexPath ----
  function count(v, what) {
    const n = v === undefined ? 0 : toInteger(v, what);
    if (n < 0) throw new TypeError(what + ' must be a non-negative integer, got ' + n);
    return n;
  }
  function readOnlyField(target, name, value, enumerable) {
    Object.defineProperty(target, name, {
      enumerable,
      get: () => value,
      set() {
        throw new TypeError(
          name + ' is read-only: structs are values, assign a whole new one instead');
      },
    });
  }
  const NSIndexPath = define(globalThis, 'NSIndexPath', class NSIndexPath {
    constructor(section, item) {
      const s = count(section, 'NSIndexPath section');
      const i = count(item, 'NSIndexPath item');
      readOnlyField(this, 'section', s, true);
      readOnlyField(this, 'item', i, true);
      readOnlyField(this, 'row', i, false);
      Object.preventExtensions(this);
    }
    static indexPathForItem(item, options) {
      if (options == null || !has(options, 'inSection')) {
        throw new TypeError('indexPathForItem needs { inSection }');
      }
      return new NSIndexPath(options.inSection, item);
    }
    static indexPathForRow(row, options) {
      if (options == null || !has(options, 'inSection')) {
        throw new TypeError('indexPathForRow needs { inSection }');
      }
      return new NSIndexPath(options.inSection, row);
    }
    toString() { return 'NSIndexPath(' + this.section + ', ' + this.item + ')'; }
  });

  const toPath = (o) => (o == null ? null : new NSIndexPath(o.section, o.item));

  // ---- UICollectionView JS shims ----
  const NativeCollectionView = globalThis.UICollectionView;
  const visibleDesc =
    Object.getOwnPropertyDescriptor(NativeCollectionView.prototype, 'indexPathsForVisibleItems');
  const selectedDesc =
    Object.getOwnPropertyDescriptor(NativeCollectionView.prototype, 'indexPathsForSelectedItems');
  const nativeRegisterClass = NativeCollectionView.prototype.__registerClassNative;
  delete NativeCollectionView.prototype.__registerClassNative;

  extendNativePrototype(NativeCollectionView, class {
    get indexPathsForVisibleItems() { return visibleDesc.get.call(this).map(toPath); }
    get indexPathsForSelectedItems() { return selectedDesc.get.call(this).map(toPath); }
    registerClass(cellClass, options) {
      const isCell = cellClass === UICollectionViewCell ||
        (typeof cellClass === 'function' && cellClass.prototype instanceof UICollectionViewCell);
      if (!isCell) {
        throw new TypeError('registerClass needs UICollectionViewCell or a subclass of it');
      }
      if (cellClass !== UICollectionViewCell && cellClass !== UICollectionViewListCell) {
        const nativeName = cellClass.prototype instanceof UICollectionViewListCell
          ? 'UICollectionViewListCell'
          : 'UICollectionViewCell';
        throw new TypeError(
          'registerClass needs a native cell class: the system creates the cells, so ' +
          (cellClass.name || 'this class') + ' would never be built; register ' +
          nativeName + ' instead');
      }
      const o = options === undefined || options === null ? {} : options;
      if (!has(o, 'forCellWithReuseIdentifier')) {
        throw new TypeError('registerClass needs { forCellWithReuseIdentifier }');
      }
      const nativeName = cellClass === UICollectionViewListCell
        ? 'UICollectionViewListCell'
        : 'UICollectionViewCell';
      return nativeRegisterClass.call(this, nativeName, toText(o.forCellWithReuseIdentifier));
    }
  });

  // The indexPath carried by UICollectionViewItemEvent arrives as { section, item }
  eventFieldConverters.set('UICollectionViewItemEvent', (fields) => (
    fields.indexPath != null ? { indexPath: toPath(fields.indexPath) } : fields));

  // ---- UICollectionViewDiffableDataSource JS wrapper ----
  const NativeDataSource = globalThis.UICollectionViewDiffableDataSource;
  const nativeApplySnapshot = NativeDataSource.prototype.__applySnapshot;
  const nativeApplyReload = NativeDataSource.prototype.__applySnapshotUsingReloadData;
  const nativeProvideCell = NativeDataSource.prototype.__provideCell;
  delete NativeDataSource.prototype.__applySnapshot;
  delete NativeDataSource.prototype.__applySnapshotUsingReloadData;
  delete NativeDataSource.prototype.__provideCell;

  const providers = new WeakMap();

  function applyWith(source, fn, args) {
    let settle;
    const done = new Promise((resolve) => { settle = resolve; });
    const completion = registerBlock(() => settle(undefined), true);
    try {
      fn.apply(source, args.concat([completion]));
    } catch (err) {
      releaseBlock(completion);
      throw err;
    }
    return done;
  }

  extendNativePrototype(NativeDataSource, class {
    applySnapshot(snapshot, options) {
      const o = options === undefined || options === null ? {} : options;
      const animating = has(o, 'animatingDifferences') ? toBoolean(o.animatingDifferences) : true;
      return applyWith(this, nativeApplySnapshot, [snapshot, animating]);
    }
    applySnapshotUsingReloadData(snapshot) {
      return applyWith(this, nativeApplyReload, [snapshot]);
    }
  });

  const ProxiedDataSource = new Proxy(NativeDataSource, {
    construct(target, args, newTarget) {
      const [collectionView, options] = args;
      if (!(collectionView instanceof UICollectionView)) {
        throw new TypeError('UICollectionViewDiffableDataSource needs a UICollectionView');
      }
      const o = options === undefined || options === null ? {} : options;
      if (typeof o.cellProvider !== 'function') {
        throw new TypeError('UICollectionViewDiffableDataSource: cellProvider must be a function');
      }
      const made = Reflect.construct(target, [collectionView], newTarget);
      providers.set(made, { provide: o.cellProvider, collectionView });
      return made;
    },
  });
  define(globalThis, 'UICollectionViewDiffableDataSource', ProxiedDataSource);

  internalEventHandlers.set('@cell', (source, request) => {
    const entry = providers.get(source);
    if (entry === undefined) {
      throw new TypeError(
        'UICollectionViewDiffableDataSource: no cellProvider is attached to this data source');
    }
    const cell = entry.provide(entry.collectionView,
                               new NSIndexPath(request.section, request.item), request.id);
    if (!(cell instanceof UICollectionViewCell)) {
      throw new TypeError(
        'cellProvider must return a UICollectionViewCell, got ' + describeValue(cell));
    }
    nativeProvideCell.call(source, cell);
  });
})
