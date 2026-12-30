// Ergonomic RecyclerAdapter wrapper mapping viewKey <-> JS View in O(1) during layout/scroll.
(function (ctx) {
  'use strict';

  const { define } = ctx;
  const NativeRecyclerAdapter = globalThis.RecyclerAdapter;
  if (typeof NativeRecyclerAdapter !== 'function') return;

  class RecyclerAdapter extends NativeRecyclerAdapter {
    #viewsByKey = new Map();
    #keyByView = new WeakMap();
    #nextKey = 1;

    constructor(options) {
      if (options === null || typeof options !== 'object') {
        throw new TypeError('new RecyclerAdapter(options): options must be an object');
      }
      const {
        itemCount = 0,
        onCreateView,
        onBindView,
        onViewRecycled = null,
        onGetItemViewType = null,
        hasStableIds = false,
        onGetItemId = null,
      } = options;
      if (typeof onCreateView !== 'function') {
        throw new TypeError('RecyclerAdapter: options.onCreateView must be a function');
      }
      if (typeof onBindView !== 'function') {
        throw new TypeError('RecyclerAdapter: options.onBindView must be a function');
      }
      if (onViewRecycled != null && typeof onViewRecycled !== 'function') {
        throw new TypeError('RecyclerAdapter: options.onViewRecycled must be a function');
      }
      if (onGetItemViewType != null && typeof onGetItemViewType !== 'function') {
        throw new TypeError('RecyclerAdapter: options.onGetItemViewType must be a function');
      }
      if (onGetItemId != null && typeof onGetItemId !== 'function') {
        throw new TypeError('RecyclerAdapter: options.onGetItemId must be a function');
      }

      super(
        Math.trunc(Number(itemCount) || 0),
        (slotId, viewType) => {
          const view = onCreateView(viewType);
          let viewKey = this.#keyByView.get(view);
          if (viewKey === undefined) {
            viewKey = this.#nextKey++;
            this.#keyByView.set(view, viewKey);
            this.#viewsByKey.set(viewKey, view);
          }
          this._deliverCreatedView(slotId, view, viewKey);
        },
        (viewKey, position) => {
          const view = this.#viewsByKey.get(viewKey);
          if (view !== undefined) onBindView(view, position);
        },
        onViewRecycled ? (viewKey) => {
          const view = this.#viewsByKey.get(viewKey);
          if (view !== undefined) onViewRecycled(view);
        } : null,
        onGetItemViewType ? (position) => {
          NativeRecyclerAdapter._setViewTypeResult(Math.trunc(Number(onGetItemViewType(position)) || 0));
        } : null,
        Boolean(hasStableIds),
        onGetItemId ? (position) => {
          NativeRecyclerAdapter._setItemIdResult(Math.trunc(Number(onGetItemId(position)) || -1));
        } : null,
      );
    }

    dispose() {
      this.#viewsByKey.clear();
      this._disposeNative();
    }
  }

  define(globalThis, 'RecyclerAdapter', RecyclerAdapter);
})
