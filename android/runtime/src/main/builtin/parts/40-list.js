// Lists: RecyclerView, the three layout managers (LinearLayoutManager, GridLayoutManager,
// StaggeredGridLayoutManager) and the insert / remove / move animations (DefaultItemAnimator). The
// native side is ListDomain.kt.
//
// This is one part of the built-in scripts: the whole file is a single function expression; the
// runtime compiles and runs the parts in file name order, and calls each resulting function once
// with the shared ctx.
//
// Following the general rules for binding classes and the rules set for lists:
//
// - No Adapter: the content is a snapshot, items (an array of ids, or of { id, viewType }), and
//   the system computes inserts, removals and moves by id and animates them. Cells are created
//   by JS: when the system needs a new kind of cell, createview is dispatched synchronously and
//   the listener writes the created view into e.view; when it needs to fill an item into a cell,
//   bindview is dispatched synchronously. When the id stays the same but the content changes,
//   use rebindItems(ids).
// - In JS, RecyclerView is a View, not a ViewGroup: its children are added, removed and reused by
//   the system. In the JS tree, cells are the list's children (parent is the list; they are
//   attached, detached and reset on density changes together with the list), and the list holds the
//   cells it created that the system is still using.
// - Layout managers and animators are pure JS objects (state), and the native side creates one for
//   each attached native list; a layout manager is used by only one list at a time (its layout
//   values describe that list), while an animator can be shared by several lists.
// - Scrolling has no absolute position (the system does not know the height of cells not laid out
//   yet): scrollToPosition / scrollBy are actions; the scroll event carries how far it scrolled
//   this time. Lengths are dp, durations milliseconds.
(function (ctx) {
  'use strict';

  const {
    Event,
    IGNORE,
    addEventListenerOn,
    adoptManagedChild,
    attachedNative,
    define,
    defineEventClass,
    defineNativeClass,
    defineViewState,
    describeValue,
    dispatchEventOn,
    dropChild,
    enumArgument,
    enumProperty,
    kPlaceChild,
    kSubscribe,
    kView,
    nativeCall,
    nativeCallObject,
    nativeGet,
    nativeSet,
    pageOf,
    placeView,
    px,
    requireAttached,
    subscribeNative,
    toInteger,
    toText,
  } = ctx;
  const { View } = globalThis;

  // ---- Argument conversion (per Web IDL) ----

  function requireArgs(args, count, what) {
    if (args.length < count) {
      throw new TypeError("Failed to execute '" + what + "': " + count + ' argument' +
                          (count > 1 ? 's' : '') + ' required, but only ' + args.length + ' present.');
    }
  }
  function toNumber(v, what) {
    const n = Number(v);
    if (!Number.isFinite(n)) throw new TypeError(what + ': expected a finite number, got ' + describeValue(v));
    return n;
  }
  function nonNegative(v, what) {
    const n = toNumber(v, what);
    if (n < 0) throw new RangeError(what + ': expected a number not less than 0, got ' + n);
    return n;
  }
  function nonNegativeInteger(v, what) {
    const n = toInteger(v, what);
    if (n < 0) throw new RangeError(what + ': expected an integer not less than 0, got ' + n);
    return n;
  }
  function spanCountOf(v, what) {
    const n = toInteger(v, what);
    if (n < 1) throw new RangeError(what + ': expected an integer not less than 1, got ' + n);
    return n;
  }
  function toOptions(v, what) {
    if (v == null) return {};
    if (typeof v !== 'object' && typeof v !== 'function') {
      throw new TypeError(what + ': the options are not an object');
    }
    return v;
  }
  const isView = (v) => v instanceof View && v[kView] !== undefined;

  // ---- ids and the keys handed to native ----
  //
  // An id is a string or an integer (same as the iOS snapshot). '1' and 1 are two different ids, so
  // the keys handed to native carry the kind: 's…' for strings, 'n…' for integers
  const showId = (id) => (typeof id === 'string' ? JSON.stringify(id) : String(id));
  function checkId(id, what) {
    if (typeof id === 'string' || Number.isInteger(id)) return id;
    throw new TypeError(what + ': ids must be strings or integers, got ' + describeValue(id));
  }
  const keyOf = (id) => (typeof id === 'string' ? 's' + id : 'n' + String(id));
  const idOf = (key) => (key[0] === 's' ? key.slice(1) : Number(key.slice(1)));

  function iterableOf(v, what) {
    if (v === null || (typeof v !== 'object' && typeof v !== 'function') || typeof v[Symbol.iterator] !== 'function') {
      throw new TypeError(what + ': expected an array, got ' + describeValue(v));
    }
    return v;
  }

  // items: converted, checked, frozen. A wrong type or duplicate id throws TypeError
  const emptyItems = Object.freeze([]);
  function toItems(v) {
    const out = [];
    const seen = new Set();
    for (const item of iterableOf(v, 'items')) {
      let entry;
      let id;
      if (item !== null && typeof item === 'object') {
        id = checkId(item.id, 'items');
        const viewType = item.viewType === undefined ? 'default' : toText(item.viewType);
        entry = Object.freeze({ id, viewType });
      } else {
        id = checkId(item, 'items');
        entry = item;
      }
      const key = keyOf(id);
      if (seen.has(key)) throw new TypeError('items: item id ' + showId(id) + ' appears more than once');
      seen.add(key);
      out.push(entry);
    }
    return Object.freeze(out);
  }
  const itemId = (entry) => (typeof entry === 'object' ? entry.id : entry);
  const itemType = (entry) => (typeof entry === 'object' ? entry.viewType : 'default');

  // ---- Event classes ----

  const RecyclerViewCreateEvent = defineEventClass('RecyclerViewCreateEvent', Event, {
    viewType: ['string', ''],
    view: ['View?', null],
  }, { writable: ['view'] });
  // What is written into view must be a free view (no parent, not an activity's content): the cell
  // is held by the list and goes into the list. defineEventClass does not check writable fields
  // when written, so it is checked here: not a view throws TypeError
  const viewField = Object.getOwnPropertyDescriptor(RecyclerViewCreateEvent.prototype, 'view');
  Object.defineProperty(RecyclerViewCreateEvent.prototype, 'view', {
    get: viewField.get,
    set(v) {
      if (v === undefined) v = null;
      if (v !== null && !isView(v)) {
        throw new TypeError("Failed to set the 'view' property on 'RecyclerViewCreateEvent': " +
                            'the value is not of type \'View\'.');
      }
      if (v !== null && (v[kView].parent !== null || v[kView].contentOf !== null)) {
        throw new ctx.DOMException("Failed to set the 'view' property on 'RecyclerViewCreateEvent': " +
                                   'the view already has a parent', 'HierarchyRequestError');
      }
      viewField.set.call(this, v);
    },
    enumerable: true,
    configurable: true,
  });

  const RecyclerViewBindEvent = defineEventClass('RecyclerViewBindEvent', Event, {
    view: ['View?', null],
    id: [(v, what) => checkId(v, what), ''],
    position: ['integer', 0],
    viewType: ['string', ''],
  }, {
    check(o, ctorName) {
      if (o.id === undefined) {
        throw new TypeError("Failed to construct '" + ctorName + "': init.id is required");
      }
    },
  });

  // How far it scrolled this time (dp). Also dispatched when the system finishes layout and the
  // visible range changes, in which case both are 0
  defineEventClass('RecyclerViewScrollEvent', Event, {
    dx: ['number', 0],
    dy: ['number', 0],
  });

  // Events for drag to reorder and swipe to remove. itemdragstart / itemdragend / itemswipestart /
  // itemswipeend carry the cell and its id
  const RecyclerViewItemEvent = defineEventClass('RecyclerViewItemEvent', Event, {
    view: ['View?', null],
    id: ['any', null],
  });
  // itemdragmove / itemswipemove: how far the cell is from its original position in this frame
  // (dp), and whether the finger is still down
  const RecyclerViewItemOffsetEvent = defineEventClass('RecyclerViewItemOffsetEvent', RecyclerViewItemEvent, {
    dx: ['number', 0],
    dy: ['number', 0],
    isActive: ['boolean', false],
  });
  // itemmove: dragged past the neighboring item, moving from item from to item to
  const RecyclerViewItemMoveEvent = defineEventClass('RecyclerViewItemMoveEvent', RecyclerViewItemEvent, {
    from: ['integer', 0],
    to: ['integer', 0],
  });
  // itemdismiss: swiped away, and in which direction
  const RecyclerViewItemDismissEvent = defineEventClass('RecyclerViewItemDismissEvent', RecyclerViewItemEvent, {
    direction: [(v, what) => enumArgument('itemTouchDirection', v, what), 'start'],
  }, {
    check(o, ctorName) {
      if (o.direction === undefined) {
        throw new TypeError("Failed to construct '" + ctorName + "': init.direction is required");
      }
    },
  });

  // ---- Layout managers: pure JS state ----
  // While attached, the native side creates one from it and edits it in place

  const lmConfigs = new WeakMap();  // layout manager -> its state (exactly what is handed to native)
  const lmOwners = new WeakMap();   // layout manager -> the list using it
  let lmSerial = 0;

  function lmConfig(lm, what) {
    const c = lm == null ? undefined : lmConfigs.get(lm);
    if (c === undefined) throw new TypeError(what + ': Illegal invocation');
    return c;
  }

  // State changed: if the list using it is attached, hand it to native on the spot (native
  // recognizes it as the same one by id and edits it in place, without recreating it or losing the
  // scroll position)
  function reconfigure(lm) {
    const list = lmOwners.get(lm);
    const standIn = list === undefined ? null : attachedNative(list);
    if (standIn !== null) nativeCall(standIn, '@layoutManager', [Object.assign({}, lmConfigs.get(lm))]);
  }

  // Layout values: ask native while the list using it is attached, otherwise null
  function lmValue(lm, name) {
    lmConfig(lm, name);
    const list = lmOwners.get(lm);
    const standIn = list === undefined ? null : attachedNative(list);
    return standIn === null ? null : nativeCall(standIn, '@lm', [name]);
  }

  function lmProperty(Cls, name, convert) {
    Object.defineProperty(Cls.prototype, name, {
      get() { return lmConfig(this, name)[name]; },
      set(v) {
        const c = lmConfig(this, name);
        const value = convert(v, name);
        if (value === IGNORE) return;
        c[name] = value;
        reconfigure(this);
      },
      enumerable: true,
      configurable: true,
    });
  }
  function lmPageValue(Cls, name) {
    Object.defineProperty(Cls.prototype, name, {
      get() { return lmValue(this, name); },
      enumerable: true,
      configurable: true,
    });
  }

  const orientationProperty = (v, what) => enumProperty('orientation', v, what);
  const booleanProperty = (v) => Boolean(v);

  // How many cells each kind of cell spans in a grid: viewType → integer (per Web IDL's record).
  // Not an object, or a value that is not a number, throws TypeError; less than 1 throws
  // RangeError; larger than spanCount is accepted and laid out as spanning the whole row
  const noSpanSizes = Object.freeze({});
  function toSpanSizes(v, what) {
    if (v === null || (typeof v !== 'object' && typeof v !== 'function')) {
      throw new TypeError(what + ': expected an object mapping view types to span sizes, got ' + describeValue(v));
    }
    const out = {};
    for (const key of Object.keys(v)) {
      const n = toInteger(v[key], what + '.' + key);
      if (n < 1) throw new RangeError(what + '.' + key + ': expected an integer not less than 1, got ' + n);
      out[key] = n;
    }
    return Object.freeze(out);
  }

  // A list of viewTypes (the kinds that span all columns in a staggered grid): converted with
  // String(), frozen
  const noViewTypes = Object.freeze([]);
  const toViewTypes = (v, what) => Object.freeze(Array.from(iterableOf(v, what), (t) => toText(t)));

  // Laid out row by row, vertically or horizontally. Java's findFirstVisibleItemPosition() group
  // are layout values, null when there is none (Java uses -1)
  class LinearLayoutManager {
    constructor(options) {
      const what = new.target === LinearLayoutManager ? 'LinearLayoutManager' : new.target.name;
      const o = toOptions(options, what);
      const config = {
        kind: 'linear',
        token: ++lmSerial,
        orientation: 'vertical',
        reverseLayout: false,
        stackFromEnd: false,
        initialPrefetchItemCount: 2,
        recycleChildrenOnDetach: false,
        smoothScrollbarEnabled: true,
      };
      if (o.orientation !== undefined) config.orientation = enumArgument('orientation', o.orientation, what + ': orientation');
      for (const name of ['reverseLayout', 'stackFromEnd', 'recycleChildrenOnDetach', 'smoothScrollbarEnabled']) {
        if (o[name] !== undefined) config[name] = Boolean(o[name]);
      }
      if (o.initialPrefetchItemCount !== undefined) {
        config.initialPrefetchItemCount = nonNegativeInteger(o.initialPrefetchItemCount, what + ': initialPrefetchItemCount');
      }
      lmConfigs.set(this, config);
    }
  }
  lmProperty(LinearLayoutManager, 'orientation', orientationProperty);
  lmProperty(LinearLayoutManager, 'reverseLayout', booleanProperty);
  lmProperty(LinearLayoutManager, 'stackFromEnd', booleanProperty);
  lmProperty(LinearLayoutManager, 'initialPrefetchItemCount', nonNegativeInteger);
  lmProperty(LinearLayoutManager, 'recycleChildrenOnDetach', booleanProperty);
  lmProperty(LinearLayoutManager, 'smoothScrollbarEnabled', booleanProperty);
  for (const name of ['firstVisibleItemPosition', 'lastVisibleItemPosition',
                      'firstCompletelyVisibleItemPosition', 'lastCompletelyVisibleItemPosition']) {
    lmPageValue(LinearLayoutManager, name);
  }
  define(globalThis, 'LinearLayoutManager', LinearLayoutManager);

  // Grid: spanCount cells per row (per column when laid out horizontally); a row's height is that
  // of its tallest cell. spanSizes says how many cells each kind spans (Java's SpanSizeLookup:
  // layout answers that vary by item are given per viewType as state, instead of asking JS for
  // each item)
  class GridLayoutManager extends LinearLayoutManager {
    constructor(options) {
      const o = toOptions(options, 'GridLayoutManager');
      if (o.spanCount === undefined) throw new TypeError('GridLayoutManager: spanCount is required');
      if (o.stackFromEnd !== undefined && Boolean(o.stackFromEnd)) {
        throw new TypeError('GridLayoutManager: stackFromEnd is not supported on GridLayoutManager; use reverseLayout instead');
      }
      const spanCount = spanCountOf(o.spanCount, 'GridLayoutManager: spanCount');
      const spanSizes = o.spanSizes === undefined ? noSpanSizes : toSpanSizes(o.spanSizes, 'GridLayoutManager: spanSizes');
      super(options);
      const c = lmConfigs.get(this);
      c.kind = 'grid';
      c.spanCount = spanCount;
      c.spanSizes = spanSizes;
    }
  }
  {
    const base = Object.getOwnPropertyDescriptor(LinearLayoutManager.prototype, 'stackFromEnd');
    Object.defineProperty(GridLayoutManager.prototype, 'stackFromEnd', {
      get: base.get,
      set(v) {
        if (Boolean(v)) {
          console.warn('[Nacre] GridLayoutManager.stackFromEnd: not supported on GridLayoutManager (use reverseLayout instead), ignored');
          return;
        }
        base.set.call(this, false);
      },
      enumerable: true,
      configurable: true,
    });
  }
  lmProperty(GridLayoutManager, 'spanCount', spanCountOf);
  lmProperty(GridLayoutManager, 'spanSizes', toSpanSizes);
  define(globalThis, 'GridLayoutManager', GridLayoutManager);

  // Staggered grid: spanCount columns, each item goes into the currently shortest column. The kinds
  // in fullSpanViewTypes span all columns (Java puts this on the cell's LayoutParams.isFullSpan;
  // here it is given per viewType)
  class StaggeredGridLayoutManager {
    constructor(options) {
      const o = toOptions(options, 'StaggeredGridLayoutManager');
      if (o.spanCount === undefined) throw new TypeError('StaggeredGridLayoutManager: spanCount is required');
      const config = {
        kind: 'staggered',
        token: ++lmSerial,
        spanCount: spanCountOf(o.spanCount, 'StaggeredGridLayoutManager: spanCount'),
        orientation: 'vertical',
        reverseLayout: false,
        gapStrategy: 'moveItemsBetweenSpans',
        fullSpanViewTypes: noViewTypes,
      };
      if (o.fullSpanViewTypes !== undefined) {
        config.fullSpanViewTypes = toViewTypes(o.fullSpanViewTypes, 'StaggeredGridLayoutManager: fullSpanViewTypes');
      }
      if (o.orientation !== undefined) {
        config.orientation = enumArgument('orientation', o.orientation, 'StaggeredGridLayoutManager: orientation');
      }
      if (o.reverseLayout !== undefined) config.reverseLayout = Boolean(o.reverseLayout);
      if (o.gapStrategy !== undefined) {
        config.gapStrategy = enumArgument('gapStrategy', o.gapStrategy, 'StaggeredGridLayoutManager: gapStrategy');
      }
      lmConfigs.set(this, config);
    }

    // Reassigns which column each item is in (the system remembers the last assignment; use it when
    // content sizes change). Throws InvalidStateError when not on an attached list
    invalidateSpanAssignments() {
      lmConfig(this, 'invalidateSpanAssignments');
      const list = lmOwners.get(this);
      const standIn = list === undefined ? null : attachedNative(list);
      if (standIn === null) {
        throw new ctx.DOMException("Failed to execute 'invalidateSpanAssignments' on 'StaggeredGridLayoutManager': " +
                                   'it is not used by an attached RecyclerView', 'InvalidStateError');
      }
      nativeCall(standIn, '@lm', ['invalidateSpanAssignments']);
    }
  }
  lmProperty(StaggeredGridLayoutManager, 'spanCount', spanCountOf);
  lmProperty(StaggeredGridLayoutManager, 'orientation', orientationProperty);
  lmProperty(StaggeredGridLayoutManager, 'reverseLayout', booleanProperty);
  lmProperty(StaggeredGridLayoutManager, 'gapStrategy', (v, what) => enumProperty('gapStrategy', v, what));
  lmProperty(StaggeredGridLayoutManager, 'fullSpanViewTypes', toViewTypes);
  // One per column (an array); null for columns that have none
  for (const name of ['firstVisibleItemPositions', 'lastVisibleItemPositions',
                      'firstCompletelyVisibleItemPositions', 'lastCompletelyVisibleItemPositions']) {
    lmPageValue(StaggeredGridLayoutManager, name);
  }
  define(globalThis, 'StaggeredGridLayoutManager', StaggeredGridLayoutManager);

  const isLayoutManager = (v) => v != null && lmConfigs.has(v);

  // ---- Insert / remove / move animations: pure JS state, can be shared by several lists ----

  const animatorConfigs = new WeakMap();  // animator -> state
  const animatorUsers = new WeakMap();    // animator -> Set(lists using it)

  function animatorConfig(a, what) {
    const c = a == null ? undefined : animatorConfigs.get(a);
    if (c === undefined) throw new TypeError(what + ': Illegal invocation');
    return c;
  }

  class DefaultItemAnimator {
    constructor() {
      animatorConfigs.set(this, {
        addDuration: 120,
        removeDuration: 120,
        moveDuration: 250,
        changeDuration: 250,
        supportsChangeAnimations: true,
      });
      animatorUsers.set(this, new Set());
    }
  }
  // Durations are milliseconds. When changed: lists using it that are attached hand it to native on
  // the spot
  function animatorProperty(name, convert) {
    Object.defineProperty(DefaultItemAnimator.prototype, name, {
      get() { return animatorConfig(this, name)[name]; },
      set(v) {
        const c = animatorConfig(this, name);
        c[name] = convert(v, name);
        for (const list of animatorUsers.get(this)) {
          const standIn = attachedNative(list);
          if (standIn !== null && list.itemAnimator === this) {
            nativeCall(standIn, '@itemAnimator', [Object.assign({}, c)]);
          }
        }
      },
      enumerable: true,
      configurable: true,
    });
  }
  for (const name of ['addDuration', 'removeDuration', 'moveDuration', 'changeDuration']) {
    animatorProperty(name, nonNegative);
  }
  // Fade out and in when the same item's content changes (rebindItems does not count, that refills
  // the existing cell; the same id with a different viewType does)
  animatorProperty('supportsChangeAnimations', booleanProperty);
  define(globalThis, 'DefaultItemAnimator', DefaultItemAnimator);

  // ---- RecyclerView ----

  const CREATE = '@createview';
  const BIND = '@bindview';
  const RELEASE = '@cellrelease';
  const TOUCH = '@itemtouch';

  // Per list: holders maps the system's cells (native ids) → cell views; cells maps cell views → {
  // viewType, holder, handedTo } (handedTo: which native list it was handed to. When the list moves
  // to another activity, the native list is new, and the cells already created are handed to it
  // again by viewType)
  const records = new WeakMap();
  function recordOf(list) {
    let rec = records.get(list);
    if (rec === undefined) {
      rec = { holders: new Map(), cells: new Map(), touching: new Map() };
      records.set(list, rec);
    }
    return rec;
  }

  // The system needs a new kind of cell (dispatched synchronously; the system waits for it)
  function onCreate(e) {
    const list = this;
    const rec = recordOf(list);
    const { holder, viewType } = e.detail;
    const standIn = list[kView].standIn;
    if (standIn === null) return;
    // First look for an already created cell of the same kind not yet handed to this native
    // list: when the list moves to another activity, the old cells have already been created on
    // the new activity
    let cell = null;
    for (const [c, info] of rec.cells) {
      if (info.viewType === viewType && info.handedTo !== standIn) {
        cell = c;
        break;
      }
    }
    if (cell !== null) {
      placeView(cell);
    } else {
      const event = new RecyclerViewCreateEvent('createview', { viewType });
      dispatchEventOn(list, event);
      cell = event.view;
      // The listener wrote it and then put it somewhere else: also treated as not given
      if (cell !== null && (cell[kView].parent !== null || cell[kView].contentOf !== null)) cell = null;
      if (cell === null) {
        console.warn('[Nacre] createview: no view was given for view type ' + JSON.stringify(viewType) +
                     '; the item is left empty');
        return;
      }
      rec.cells.set(cell, { viewType, holder, handedTo: null });
      adoptManagedChild(list, cell);
    }
    const info = rec.cells.get(cell);
    info.holder = holder;
    info.handedTo = standIn;
    rec.holders.set(holder, cell);
    nativeCall(standIn, '@provide', [cell[kView].standIn]);
  }

  // The system wants to fill an item into a cell (dispatched synchronously)
  function onBind(e) {
    const list = this;
    const { holder, position, key, viewType } = e.detail;
    const cell = recordOf(list).holders.get(holder);
    if (cell === undefined) return;
    dispatchEventOn(list, new RecyclerViewBindEvent('bindview', { view: cell, id: idOf(key), position, viewType }));
  }

  // The system discarded a cell (the recycled pool is full, or the cell has an animation and cannot
  // go back into the pool): the list lets go of it and it becomes free again
  function onRelease(e) {
    const list = this;
    const rec = recordOf(list);
    const { holder } = e.detail;
    const cell = rec.holders.get(holder);
    rec.holders.delete(holder);
    if (cell === undefined) return;
    const info = rec.cells.get(cell);
    if (info === undefined || info.holder !== holder) return;
    rec.cells.delete(cell);
    if (cell[kView].parent === list) dropChild(list, cell);
  }

  // Every move of dragging and swiping (dispatched synchronously): start, each frame, end, position
  // change, swiped away. Native dispatches the internal event @itemtouch; here the cell is found by
  // its id and the public event is built. The default actions of a position change or swipe-away
  // (changing items) are done here: if the listener did not cancel and did not write items itself,
  // items is written once as usual (native diffs inserts, removals and moves from it); native
  // checks whether the item is still in items to decide whether it springs back
  function onTouch(e) {
    const list = this;
    const rec = recordOf(list);
    const d = e.detail;
    const cell = rec.holders.get(d.holder);
    const view = cell === undefined ? null : cell;
    if (d.phase === 'start') {
      const id = d.key === null ? null : idOf(d.key);
      rec.touching.set(d.holder, { id, action: d.action });
      dispatchEventOn(list, new RecyclerViewItemEvent('item' + d.action + 'start', { view, id }));
    } else if (d.phase === 'move') {
      const touching = rec.touching.get(d.holder);
      const id = touching === undefined ? null : touching.id;
      const event = new RecyclerViewItemOffsetEvent('item' + d.action + 'move',
        { view, id, dx: d.dx, dy: d.dy, isActive: d.isActive, cancelable: true });
      dispatchEventOn(list, event);
      if (event.defaultPrevented) e.preventDefault();
    } else if (d.phase === 'end') {
      const touching = rec.touching.get(d.holder);
      rec.touching.delete(d.holder);
      const id = touching === undefined ? null : touching.id;
      dispatchEventOn(list, new RecyclerViewItemEvent('item' + d.action + 'end', { view, id }));
    } else if (d.phase === 'reorder') {
      const before = list.items;
      const event = new RecyclerViewItemMoveEvent('itemmove',
        { view, id: idOf(d.key), from: d.from, to: d.to, cancelable: true });
      dispatchEventOn(list, event);
      if (event.defaultPrevented || list.items !== before) return;
      const entry = before.find((x) => keyOf(itemId(x)) === d.key);
      if (entry === undefined) return;
      const rest = before.filter((x) => x !== entry);
      rest.splice(Math.min(Math.max(d.to, 0), rest.length), 0, entry);
      list.items = rest;
    } else if (d.phase === 'dismiss') {
      const before = list.items;
      const event = new RecyclerViewItemDismissEvent('itemdismiss',
        { view, id: idOf(d.key), direction: d.direction, cancelable: true });
      dispatchEventOn(list, event);
      if (event.defaultPrevented || list.items !== before) return;
      list.items = before.filter((x) => keyOf(itemId(x)) !== d.key);
    }
  }

  // startDrag / startSwipe: start dragging or swiping from a drag handle. Check the arguments
  // first, then whether it is attached, then whether it is this list's cell, then whether that item
  // allows it
  function startTouch(list, view, what, kind) {
    if (!isView(view)) {
      throw new TypeError("Failed to execute '" + what + "' on 'RecyclerView': parameter 1 is not of type 'View'.");
    }
    const standIn = requireAttached(list, what);
    const info = recordOf(list).cells.get(view);
    if (info === undefined || view[kView].parent !== list || view[kView].standIn === null) {
      throw new ctx.DOMException("Failed to execute '" + what + "' on 'RecyclerView': the view is not a cell of this list",
                                 'NotFoundError');
    }
    const directions = kind === 'drag' ? list.dragDirections : list.swipeDirections;
    const types = kind === 'drag' ? list.dragViewTypes : list.swipeViewTypes;
    if (directions.length === 0 || (types !== null && !types.includes(info.viewType))) {
      throw new ctx.DOMException("Failed to execute '" + what + "' on 'RecyclerView': " +
                                 (kind === 'drag' ? 'dragging' : 'swiping') + ' is not enabled for this item',
                                 'InvalidStateError');
    }
    if (nativeCall(standIn, '@startTouch', [kind, view[kView].standIn]) !== true) {
      throw new ctx.DOMException("Failed to execute '" + what + "' on 'RecyclerView': the view is not shown in this list",
                                 'NotFoundError');
    }
  }

  class RecyclerView extends View {
    constructor() {
      super();
      addEventListenerOn(this, CREATE, onCreate);
      addEventListenerOn(this, BIND, onBind);
      addEventListenerOn(this, RELEASE, onRelease);
      addEventListenerOn(this, TOUCH, onTouch);
    }

    // Start dragging from a drag handle (call it in the handle's touchstart: the system needs the
    // finger to be down on the list). The item must be draggable
    startDrag(view) {
      requireArgs(arguments, 1, 'startDrag');
      startTouch(this, view, 'startDrag', 'drag');
    }

    // Start swiping from a drag handle, same as above
    startSwipe(view) {
      requireArgs(arguments, 1, 'startSwipe');
      startTouch(this, view, 'startSwipe', 'swipe');
    }

    // Move to item position, taking effect at the next layout (as in Java): without offset it
    // scrolls the least distance to make it fully visible (if it is further down it stops at the
    // end, if further up at the start, and if already fully visible it does not move); with offset
    // it puts it at the start, then offset dp inward. position beyond items throws RangeError
    scrollToPosition(position, options) {
      requireArgs(arguments, 1, 'scrollToPosition');
      const at = positionArg(this, position, 'scrollToPosition');
      const o = toOptions(options, 'scrollToPosition');
      const offset = o.offset === undefined ? null : toNumber(o.offset, 'scrollToPosition: offset');
      const standIn = requireAttached(this, 'scrollToPosition');
      const page = pageOf(this.activity);
      nativeCall(standIn, '@scrollToPosition', [at, offset === null ? null : px(page, offset)]);
    }

    // Smoothly scroll to item position: keep scrolling in that direction, and once it shows up,
    // slow down and align
    smoothScrollToPosition(position) {
      requireArgs(arguments, 1, 'smoothScrollToPosition');
      const at = positionArg(this, position, 'smoothScrollToPosition');
      nativeCall(requireAttached(this, 'smoothScrollToPosition'), 'smoothScrollToPosition', [at]);
    }

    // Scroll by dx, dy (dp), completed on the spot. Stops at the ends
    scrollBy(dx, dy) {
      requireArgs(arguments, 2, 'scrollBy');
      const x = toNumber(dx, 'scrollBy');
      const y = toNumber(dy, 'scrollBy');
      const standIn = requireAttached(this, 'scrollBy');
      const page = pageOf(this.activity);
      nativeCall(standIn, 'scrollBy', [px(page, x), px(page, y)]);
    }

    // Smoothly scroll by dx, dy (dp). duration is milliseconds; omitted, the system decides from
    // the distance
    smoothScrollBy(dx, dy, options) {
      requireArgs(arguments, 2, 'smoothScrollBy');
      const x = toNumber(dx, 'smoothScrollBy');
      const y = toNumber(dy, 'smoothScrollBy');
      const o = toOptions(options, 'smoothScrollBy');
      const duration = o.duration === undefined ? null : nonNegativeInteger(o.duration, 'smoothScrollBy: duration');
      const standIn = requireAttached(this, 'smoothScrollBy');
      const page = pageOf(this.activity);
      nativeCall(standIn, 'smoothScrollBy', [px(page, x), px(page, y), duration]);
    }

    // Stop the scroll in progress (a fling or an animated scroll)
    stopScroll() {
      nativeCall(requireAttached(this, 'stopScroll'), 'stopScroll', []);
    }

    // Which item this cell currently shows. null if it is not this list's cell or shows nothing (in
    // the recycled pool)
    positionOf(view) {
      requireArgs(arguments, 1, 'positionOf');
      if (!isView(view)) {
        throw new TypeError("Failed to execute 'positionOf' on 'RecyclerView': parameter 1 is not of type 'View'.");
      }
      const standIn = attachedNative(this);
      if (standIn === null || view[kView].parent !== this || view[kView].standIn === null) return null;
      return nativeCall(standIn, '@positionOf', [view[kView].standIn]);
    }

    // Which cell item position currently uses; null if not laid out (off screen, out of range) or
    // while free
    viewAt(position) {
      requireArgs(arguments, 1, 'viewAt');
      const at = toInteger(position, 'viewAt');
      const standIn = attachedNative(this);
      if (standIn === null || at < 0) return null;
      return nativeCallObject(standIn, '@viewAt', [at]);
    }

    // The content of these items changed (the ids did not): dispatch bindview again on their
    // existing cells. An id not in items throws NotFoundError. That the data changed has nothing
    // to do with being attached: a detached list's native cells are still there, so native is told
    // anyway and refills them when it is put back; if it has never been attached (no cells) it
    // does nothing
    rebindItems(ids) {
      requireArgs(arguments, 1, 'rebindItems');
      const present = new Set(this.items.map((entry) => keyOf(itemId(entry))));
      const keys = [];
      for (const id of iterableOf(ids, 'rebindItems')) {
        const key = keyOf(checkId(id, 'rebindItems'));
        if (!present.has(key)) {
          throw new ctx.DOMException("Failed to execute 'rebindItems' on 'RecyclerView': there is no item with id " +
                                     showId(id), 'NotFoundError');
        }
        keys.push(key);
      }
      const standIn = this[kView].standIn;
      if (standIn !== null && keys.length > 0) nativeCall(standIn, '@rebind', [keys]);
    }

    // Native events: scroll is subscribed at the View level by 36-scroll.js (claimed on the native
    // side by ListDomain), and scrollstatechange here. The three internal ones need no
    // subscription: the native list always dispatches them
    [kSubscribe](type, on) {
      if (type === CREATE || type === BIND || type === RELEASE || type === TOUCH) return;
      if (type === 'scrollstatechange') subscribeNative(this, type, on);
      else super[kSubscribe](type, on);
    }
  }
  defineNativeClass('RecyclerView', RecyclerView);
  ctx.enableTouchIntercept(RecyclerView);

  function positionArg(list, position, what) {
    const at = toInteger(position, what);
    const count = list.items.length;
    if (at < 0 || at >= count) {
      throw new RangeError("Failed to execute '" + what + "' on 'RecyclerView': position " + at +
                           ' is out of range [0, ' + (count - 1) + ']');
    }
    return at;
  }

  // A cell's view.layout (pixels computed by 31-layout.js): native edits its LayoutParams in place
  Object.defineProperty(RecyclerView.prototype, kPlaceChild, {
    value(cellStandIn, spec) {
      const standIn = this[kView].standIn;
      if (standIn !== null) nativeCall(standIn, '@cellLayout', [cellStandIn, spec]);
    },
  });

  // ---- States ----

  defineViewState(RecyclerView, 'layoutManager', {
    order: 900,
    initial: null,
    convert: (v) => {
      if (v == null) return null;
      if (!isLayoutManager(v)) {
        throw new TypeError("Failed to set the 'layoutManager' property on 'RecyclerView': " +
                            'the value is not a LinearLayoutManager, GridLayoutManager or StaggeredGridLayoutManager.');
      }
      return v;
    },
    apply: (standIn, lm) => nativeCall(standIn, '@layoutManager', [lm === null ? null : Object.assign({}, lmConfigs.get(lm))]),
  });
  // A layout manager is used by only one list at a time: its layout values (which items are
  // visible) describe that list
  const lmState = Object.getOwnPropertyDescriptor(RecyclerView.prototype, 'layoutManager');
  Object.defineProperty(RecyclerView.prototype, 'layoutManager', {
    get: lmState.get,
    set(v) {
      const owner = isLayoutManager(v) ? lmOwners.get(v) : undefined;
      if (owner !== undefined && owner !== this) {
        throw new ctx.DOMException("Failed to set the 'layoutManager' property on 'RecyclerView': " +
                                   'the layout manager is used by another RecyclerView', 'InvalidStateError');
      }
      const old = lmState.get.call(this);
      lmState.set.call(this, v);
      const now = lmState.get.call(this);
      if (old === now) return;
      if (old !== null) lmOwners.delete(old);
      if (now !== null) lmOwners.set(now, this);
    },
    enumerable: false,
    configurable: true,
  });

  defineViewState(RecyclerView, 'items', {
    order: 910,
    initial: emptyItems,
    convert: toItems,
    // Native receives two lists: keys and viewTypes. While the system is laying out (written inside
    // bindview), native waits for this layout to finish before using them
    apply: (standIn, items) => nativeSet(standIn, 'items', [items.map((e) => keyOf(itemId(e))), items.map(itemType)]),
  });

  // The default is the list's own DefaultItemAnimator, created on first read (a newly created
  // native list comes with one anyway, with the same values)
  const kUnset = Symbol('defaultAnimator');
  defineViewState(RecyclerView, 'itemAnimator', {
    order: 920,
    initial: kUnset,
    convert: (v) => {
      if (v == null) return null;
      if (!animatorConfigs.has(v)) {
        throw new TypeError("Failed to set the 'itemAnimator' property on 'RecyclerView': " +
                            'the value is not a DefaultItemAnimator or RecyclerViewItemAnimator.');
      }
      return v;
    },
    apply: (standIn, a) => nativeCall(standIn, '@itemAnimator', [a === null ? null : Object.assign({}, animatorConfigs.get(a))]),
  });
  const animatorState = Object.getOwnPropertyDescriptor(RecyclerView.prototype, 'itemAnimator');
  Object.defineProperty(RecyclerView.prototype, 'itemAnimator', {
    get() {
      const value = animatorState.get.call(this);
      if (value !== kUnset) return value;
      const a = new DefaultItemAnimator();
      animatorUsers.get(a).add(this);
      this[kView].values.set('itemAnimator', a);
      return a;
    },
    set(v) {
      const old = this.itemAnimator;
      animatorState.set.call(this, v);
      const now = animatorState.get.call(this);
      if (old === now) return;
      if (old !== null) animatorUsers.get(old).delete(this);
      if (now !== null) animatorUsers.get(now).add(this);
    },
    enumerable: false,
    configurable: true,
  });

  // The list's own size does not change with its content (fixed width and height, or filling its
  // parent): no need to re-measure the list when the content changes
  defineViewState(RecyclerView, 'hasFixedSize', {
    order: 930,
    initial: false,
    convert: (v) => Boolean(v),
    apply: (standIn, value) => nativeSet(standIn, 'hasFixedSize', value),
  });

  // How many cells scrolled off screen are kept outside the recycled pool (no refill needed when
  // they come back)
  defineViewState(RecyclerView, 'itemViewCacheSize', {
    order: 930,
    initial: 2,
    convert: nonNegativeInteger,
    apply: (standIn, value) => nativeSet(standIn, 'itemViewCacheSize', value),
  });

  // ---- Drag to reorder, swipe to remove ----
  //
  // When any of the eight states changes, the whole set is handed to native (@itemTouch): both
  // directions empty means not installed (Java's attachToRecyclerView(null))
  function touchConfig(view) {
    return {
      drag: view.dragDirections,
      swipe: view.swipeDirections,
      dragTypes: view.dragViewTypes,
      swipeTypes: view.swipeViewTypes,
      longPress: view.isLongPressDragEnabled,
      itemViewSwipe: view.isItemViewSwipeEnabled,
      swipeThreshold: view.swipeThreshold,
      moveThreshold: view.moveThreshold,
    };
  }
  const applyTouch = (standIn, value, page, view) => nativeCall(standIn, '@itemTouch', [touchConfig(view)]);

  // An array of directions (a bitmask): if one name is unrecognized, log a warning and the whole
  // write has no effect
  function toDirections(v, what) {
    const out = [];
    for (const name of iterableOf(v, what)) {
      const checked = enumProperty('itemTouchDirection', name, what);
      if (checked === IGNORE) return IGNORE;
      out.push(checked);
    }
    return Object.freeze(out);
  }
  function toFraction(v, what) {
    const n = toNumber(v, what);
    if (n < 0 || n > 1) throw new RangeError(what + ': expected a number between 0 and 1, got ' + n);
    return n;
  }
  const touchStates = [
    // Which directions it can be dragged and swiped: 'up' / 'down' / 'left' / 'right' / 'start'
    // / 'end'
    ['dragDirections', noViewTypes, toDirections],
    ['swipeDirections', noViewTypes, toDirections],
    // Which kinds of cells can be dragged and swiped; null means all kinds
    ['dragViewTypes', null, (v, what) => (v === null || v === undefined ? null : toViewTypes(v, what))],
    ['swipeViewTypes', null, (v, what) => (v === null || v === undefined ? null : toViewTypes(v, what))],
    // Long press starts a drag, and a finger swiping on a cell starts a swipe; with these off, only
    // startDrag / startSwipe work
    ['isLongPressDragEnabled', true, (v) => Boolean(v)],
    ['isItemViewSwipeEnabled', true, (v) => Boolean(v)],
    // How far it must be swiped out to count as swiped away, and how far past the neighboring item
    // it must be dragged to change position, 0 to 1
    ['swipeThreshold', 0.5, toFraction],
    ['moveThreshold', 0.5, toFraction],
  ];
  for (const [name, initial, convert] of touchStates) {
    defineViewState(RecyclerView, name, { order: 950, initial, convert, apply: applyTouch });
  }

  // Where it stops after release or a fling: 'none' (wherever it scrolled to), 'center' (the item
  // nearest the center line lines up with it, Java's LinearSnapHelper), 'page' (one item at a time,
  // stopping squarely, Java's PagerSnapHelper). A misspelled name logs a warning and leaves the
  // value unchanged
  defineViewState(RecyclerView, 'snap', {
    order: 940,
    initial: 'none',
    convert: (v, what) => enumProperty('snap', v, what),
    apply: (standIn, value) => nativeSet(standIn, 'snap', value),
  });

  // ---- Layout values ----

  // Which item it is stopped at now (when snap is not 'none'); null while free, when snap is
  // 'none', or when there are no items. "Which page am I on": read this when scrollstatechange
  // becomes 'idle'
  Object.defineProperty(RecyclerView.prototype, 'snapPosition', {
    get() {
      const standIn = attachedNative(this);
      return standIn === null ? null : nativeGet(standIn, 'snapPosition');
    },
    enumerable: false,
    configurable: true,
  });

  // 'idle', 'dragging' (a finger is dragging), 'settling' (flinging or scrolling with animation);
  // null while free
  Object.defineProperty(RecyclerView.prototype, 'scrollState', {
    get() {
      const standIn = attachedNative(this);
      return standIn === null ? null : nativeGet(standIn, 'scrollState');
    },
    enumerable: false,
    configurable: true,
  });
  // Three quantities for building a scrollbar (dp): how far it has scrolled, the total length, and
  // the visible length. When cell heights differ they are estimated from the visible cells
  for (const name of ['verticalScrollOffset', 'verticalScrollRange', 'verticalScrollExtent',
                      'horizontalScrollOffset', 'horizontalScrollRange', 'horizontalScrollExtent']) {
    Object.defineProperty(RecyclerView.prototype, name, {
      get() {
        const standIn = attachedNative(this);
        return standIn === null ? null : nativeGet(standIn, name) / pageOf(this.activity).density;
      },
      enumerable: false,
      configurable: true,
    });
  }

  Object.assign(ctx, {
    listAnimatorConfigs: animatorConfigs,
    listAnimatorUsers: animatorUsers,
    listIdOf: idOf,
    listRecordOf: recordOf,
  });
})
