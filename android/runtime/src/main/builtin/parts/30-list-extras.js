// List extras: RecyclerItemDecoration, GridLayoutManager.setSpanSizeLookup, and ItemTouchHelper.
(function (ctx) {
  'use strict';

  const { define } = ctx;

  const {
    DividerItemDecoration,
    GridLayoutManager,
  } = globalThis;

  // ---------- 1. GridLayoutManager.setSpanSizeLookup ----------

  const glmSetLookup = GridLayoutManager.prototype._setSpanSizeLookup;
  const glmSetResult = GridLayoutManager._setSpanSizeResult;
  delete GridLayoutManager.prototype._setSpanSizeLookup;
  delete GridLayoutManager._setSpanSizeResult;

  define(GridLayoutManager.prototype, 'setSpanSizeLookup', function setSpanSizeLookup(lookup) {
    if (!(this instanceof GridLayoutManager)) {
      throw new TypeError('setSpanSizeLookup: Illegal invocation');
    }
    if (lookup === null || lookup === undefined) {
      glmSetLookup.call(this, null);
      return;
    }
    if (typeof lookup !== 'function') {
      throw new TypeError('setSpanSizeLookup: expected a function or null');
    }
    glmSetLookup.call(this, (position) => {
      const span = Math.trunc(Number(lookup(position)));
      glmSetResult(Number.isFinite(span) && span >= 1 ? span : 1);
    });
  });

  // ---------- 2. RecyclerItemDecoration ----------

  const NativeDecoration = globalThis.RecyclerItemDecoration;
  const consumeView = NativeDecoration._consumeCallbackView;
  const setPendingOffsets = NativeDecoration._setPendingOffsets;
  const decoSetOffsetsRaw = NativeDecoration.prototype._setOffsetsRaw;
  delete NativeDecoration._consumeCallbackView;
  delete NativeDecoration._setPendingOffsets;
  delete NativeDecoration.prototype._setOffsetsRaw;

  function toPxInt(v, name) {
    if (v === undefined || v === null) return 0;
    const n = Number(v);
    if (!Number.isFinite(n)) {
      throw new TypeError('RecyclerItemDecoration: ' + name + ' must be a finite number');
    }
    return Math.trunc(n);
  }

  class RecyclerItemDecoration extends NativeDecoration {
    constructor(options) {
      if (options !== undefined && options !== null &&
          (typeof options !== 'object' || Array.isArray(options))) {
        throw new TypeError('new RecyclerItemDecoration(options): options must be an object');
      }
      const o = options || {};
      const l = toPxInt(o.left, 'left');
      const t = toPxInt(o.top, 'top');
      const r = toPxInt(o.right, 'right');
      const b = toPxInt(o.bottom, 'bottom');
      const fn = o.getItemOffsets;
      if (fn !== undefined && fn !== null && typeof fn !== 'function') {
        throw new TypeError('RecyclerItemDecoration: options.getItemOffsets must be a function');
      }
      const cb = typeof fn === 'function' ? (position, itemCount) => {
        const view = consumeView(0);
        const res = fn(view, position, itemCount);
        if (res && typeof res === 'object') {
          setPendingOffsets(
            Math.trunc(Number(res.left) || 0),
            Math.trunc(Number(res.top) || 0),
            Math.trunc(Number(res.right) || 0),
            Math.trunc(Number(res.bottom) || 0),
          );
        }
      } : null;
      super(l, t, r, b, cb);
    }

    setOffsets(offsets) {
      if (offsets === null || typeof offsets !== 'object') {
        throw new TypeError('setOffsets: offsets must be an object');
      }
      decoSetOffsetsRaw.call(
        this,
        toPxInt(offsets.left, 'left'),
        toPxInt(offsets.top, 'top'),
        toPxInt(offsets.right, 'right'),
        toPxInt(offsets.bottom, 'bottom'),
      );
    }
  }

  Object.setPrototypeOf(DividerItemDecoration.prototype, RecyclerItemDecoration.prototype);
  Object.setPrototypeOf(DividerItemDecoration, RecyclerItemDecoration);
  define(globalThis, 'RecyclerItemDecoration', RecyclerItemDecoration);

  // ---------- 3. ItemTouchHelper ----------

  const NativeITH = globalThis.ItemTouchHelper;
  const setPendingFlags = NativeITH._setPendingMovementFlags;
  const setPendingMoved = NativeITH._setPendingMoveResult;
  delete NativeITH._setPendingMovementFlags;
  delete NativeITH._setPendingMoveResult;

  class ItemTouchHelper extends NativeITH {
    constructor(options) {
      if (options === null || typeof options !== 'object' || Array.isArray(options)) {
        throw new TypeError('new ItemTouchHelper(options): options must be an object');
      }
      const {
        dragDirs = 0,
        swipeDirs = 0,
        isLongPressDragEnabled = true,
        isItemViewSwipeEnabled = true,
        onMove = null,
        onSwiped = null,
        onSelectedChanged = null,
        clearView = null,
      } = options;

      if (typeof dragDirs !== 'number' && typeof dragDirs !== 'function') {
        throw new TypeError('ItemTouchHelper: dragDirs must be a number or function');
      }
      if (typeof swipeDirs !== 'number' && typeof swipeDirs !== 'function') {
        throw new TypeError('ItemTouchHelper: swipeDirs must be a number or function');
      }
      for (const [k, v] of [
        ['onMove', onMove],
        ['onSwiped', onSwiped],
        ['onSelectedChanged', onSelectedChanged],
        ['clearView', clearView],
      ]) {
        if (v != null && typeof v !== 'function') {
          throw new TypeError('ItemTouchHelper: options.' + k + ' must be a function');
        }
      }

      const dynamicMovement = typeof dragDirs === 'function' || typeof swipeDirs === 'function';
      const movementCb = dynamicMovement ? () => {
        const rv = consumeView(2);
        const view = consumeView(0);
        const d = typeof dragDirs === 'function' ? Math.trunc(Number(dragDirs(rv, view)) || 0) : Math.trunc(dragDirs);
        const s = typeof swipeDirs === 'function' ? Math.trunc(Number(swipeDirs(rv, view)) || 0) : Math.trunc(swipeDirs);
        setPendingFlags(d, s);
      } : null;

      const moveCb = onMove ? (fromPos, toPos) => {
        const rv = consumeView(2);
        const src = consumeView(0);
        const tgt = consumeView(1);
        setPendingMoved(Boolean(onMove(rv, src, tgt, fromPos, toPos)));
      } : null;

      const swipeCb = onSwiped ? (direction, position) => {
        const view = consumeView(0);
        onSwiped(view, direction, position);
      } : null;

      const selectedCb = onSelectedChanged ? (actionState) => {
        const view = consumeView(0);
        onSelectedChanged(view, actionState);
      } : null;

      const clearCb = clearView ? () => {
        const rv = consumeView(2);
        const view = consumeView(0);
        clearView(rv, view);
      } : null;

      super(
        typeof dragDirs === 'number' ? Math.trunc(dragDirs) : 0,
        typeof swipeDirs === 'number' ? Math.trunc(swipeDirs) : 0,
        Boolean(isLongPressDragEnabled),
        Boolean(isItemViewSwipeEnabled),
        movementCb,
        moveCb,
        swipeCb,
        selectedCb,
        clearCb,
      );
    }
  }

  define(globalThis, 'ItemTouchHelper', ItemTouchHelper);
})
