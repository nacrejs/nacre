// Lists: RecyclerView, its three layout managers (LinearLayoutManager, GridLayoutManager,
// StaggeredGridLayoutManager) and the insert / remove / move animations (DefaultItemAnimator).
//
// There is no Adapter. The content is a snapshot, `items` (an array of ids, or of `{ id, viewType }`);
// write a new one and the system works out the inserts, removals and moves by id and animates them.
// Cells are created by JS: when the system needs a new kind of cell, `createview` is dispatched
// synchronously and the listener writes the view it built into `e.view`; when an item is to be
// filled into a cell, `bindview` is dispatched synchronously. When an id stays the same but its
// content changed, call `rebindItems(ids)`.
//
// RecyclerView is a View, not a ViewGroup: the system adds, removes and reuses its child views. A
// cell's `parent` is the list. Layout managers and animators are plain state; a layout manager serves
// one list at a time, an animator can be shared. Scrolling has no absolute position: scrollToPosition
// and scrollBy are actions, and the scroll event carries how far this scroll went.
//
// Lengths are dp, durations milliseconds.

// ---- Items ----

/** An item's id: a string or an integer. `'1'` and `1` are two different ids. */
type RecyclerViewItemId = string | number;

/**
 * An entry of `items` as read back: an id alone (its kind is `'default'`), or a frozen
 * `{ id, viewType }`.
 */
type RecyclerViewItem = RecyclerViewItemId | { readonly id: RecyclerViewItemId; readonly viewType: string };

/** An entry written to `items`: an id alone, or `{ id, viewType }` (`viewType` defaults to `'default'`). */
type RecyclerViewItemInit = RecyclerViewItemId | { id: RecyclerViewItemId; viewType?: string };

// ---- Enums ----

/**
 * How a staggered grid handles gaps that open when items change size
 * (`StaggeredGridLayoutManager.gapStrategy`).
 */
type GapStrategy = 'none' | 'moveItemsBetweenSpans';

/**
 * Where a list stops after the finger lifts or a fling: `'none'` wherever it scrolled to,
 * `'center'` the item nearest the center lines up with it, `'page'` one item at a time.
 */
type Snap = 'none' | 'center' | 'page';

/** A direction an item can be dragged or swiped in. `'start'` and `'end'` follow the layout direction. */
type ItemTouchDirection = 'up' | 'down' | 'left' | 'right' | 'start' | 'end';

// ---- Event classes ----

interface RecyclerViewCreateEventInit extends EventInit {
  viewType?: string;
  view?: View | null;
}

/** `createview`: the system needs a new kind of cell. Write the view you built into `view`. */
declare class RecyclerViewCreateEvent extends Event {
  constructor(type: string, init?: RecyclerViewCreateEventInit);
  /** The kind of cell needed (the `viewType` of the item). */
  readonly viewType: string;
  /**
   * The cell. Starts as `null`; the listener writes a free view into it (one with no parent).
   * Left `null`, the item stays empty and a warning is logged. Writing a view that already has a
   * parent throws a `HierarchyRequestError` `DOMException`.
   */
  view: View | null;
}

interface RecyclerViewBindEventInit extends EventInit {
  view?: View | null;
  id: RecyclerViewItemId;
  position?: number;
  viewType?: string;
}

/** `bindview`: fill an item into a cell. */
declare class RecyclerViewBindEvent extends Event {
  constructor(type: string, init: RecyclerViewBindEventInit);
  /** The cell to fill. Always set when the list dispatches it. */
  readonly view: View | null;
  /** The id of the item to fill. */
  readonly id: RecyclerViewItemId;
  /** The item's position in `items`. */
  readonly position: number;
  readonly viewType: string;
}

interface RecyclerViewScrollEventInit extends EventInit {
  dx?: number;
  dy?: number;
}

/**
 * `scroll` on a list: how far it scrolled this time. Also dispatched with both `0` after the system
 * lays out and the visible range changes.
 */
declare class RecyclerViewScrollEvent extends Event {
  constructor(type: string, init?: RecyclerViewScrollEventInit);
  /** In dp. */
  readonly dx: number;
  /** In dp. */
  readonly dy: number;
}

interface RecyclerViewItemEventInit extends EventInit {
  view?: View | null;
  id?: RecyclerViewItemId | null;
}

/** `itemdragstart`, `itemdragend`, `itemswipestart`, `itemswipeend`: the cell and its item's id. */
declare class RecyclerViewItemEvent extends Event {
  constructor(type: string, init?: RecyclerViewItemEventInit);
  /** The cell being dragged or swiped. */
  readonly view: View | null;
  /** The item's id; `null` when the cell shows no item. */
  readonly id: RecyclerViewItemId | null;
}

interface RecyclerViewItemOffsetEventInit extends RecyclerViewItemEventInit {
  dx?: number;
  dy?: number;
  isActive?: boolean;
}

/**
 * `itemdragmove`, `itemswipemove`: every frame of a drag or swipe. `preventDefault()` skips the
 * default translation of the cell for this frame.
 */
declare class RecyclerViewItemOffsetEvent extends RecyclerViewItemEvent {
  constructor(type: string, init?: RecyclerViewItemOffsetEventInit);
  /** How far the cell is from its position, in dp. */
  readonly dx: number;
  /** How far the cell is from its position, in dp. */
  readonly dy: number;
  /** Whether the finger is still down (`false` while the cell settles after release). */
  readonly isActive: boolean;
}

interface RecyclerViewItemMoveEventInit extends RecyclerViewItemEventInit {
  from?: number;
  to?: number;
}

/**
 * `itemmove`: a dragged item passed its neighbor. Unless canceled, the runtime moves it in `items`;
 * `preventDefault()` keeps the positions, and writing `items` in the listener takes over.
 */
declare class RecyclerViewItemMoveEvent extends RecyclerViewItemEvent {
  constructor(type: string, init?: RecyclerViewItemMoveEventInit);
  /** The position it moves from. */
  readonly from: number;
  /** The position it moves to. */
  readonly to: number;
}

interface RecyclerViewItemDismissEventInit extends RecyclerViewItemEventInit {
  direction: ItemTouchDirection;
}

/**
 * `itemdismiss`: an item was swiped away. Unless canceled, the runtime removes it from `items`;
 * `preventDefault()` springs it back, and writing `items` in the listener takes over.
 */
declare class RecyclerViewItemDismissEvent extends RecyclerViewItemEvent {
  constructor(type: string, init: RecyclerViewItemDismissEventInit);
  /** Which way it was swiped. */
  readonly direction: ItemTouchDirection;
}

// ---- Layout managers ----

interface LinearLayoutManagerOptions {
  /** Defaults to `'vertical'`. */
  orientation?: Orientation;
  /** Defaults to `false`. */
  reverseLayout?: boolean;
  /** Defaults to `false`. */
  stackFromEnd?: boolean;
  /** Defaults to `2`. */
  initialPrefetchItemCount?: number;
  /** Defaults to `false`. */
  recycleChildrenOnDetach?: boolean;
  /** Defaults to `true`. */
  smoothScrollbarEnabled?: boolean;
}

/**
 * Lays the items out one after another, in a column or a row. Serves one list at a time; its layout
 * values describe that list, and are `null` while it is not on an attached list.
 *
 * ```js
 * const list = new RecyclerView();
 * list.layoutManager = new LinearLayoutManager({ orientation: 'horizontal' });
 * ```
 */
declare class LinearLayoutManager {
  /** Throws a `TypeError` for a misspelled `orientation`. */
  constructor(options?: LinearLayoutManagerOptions);
  /** Column or row. Defaults to `'vertical'`. */
  orientation: Orientation;
  /** Lays out from the end (the bottom, or the end side). Defaults to `false`. */
  reverseLayout: boolean;
  /** Fills the list from its end, like a chat. Defaults to `false`. */
  stackFromEnd: boolean;
  /** How many items to prepare ahead when nested in another list. Defaults to `2`. */
  initialPrefetchItemCount: number;
  /** Recycle the cells when the list is detached. Defaults to `false`. */
  recycleChildrenOnDetach: boolean;
  /** Estimate the scrollbar from the visible cells' sizes. Defaults to `true`. */
  smoothScrollbarEnabled: boolean;
  /** The first item at least partly visible; `null` when there is none. */
  readonly firstVisibleItemPosition: number | null;
  /** The last item at least partly visible; `null` when there is none. */
  readonly lastVisibleItemPosition: number | null;
  /** The first item fully visible; `null` when there is none. */
  readonly firstCompletelyVisibleItemPosition: number | null;
  /** The last item fully visible; `null` when there is none. */
  readonly lastCompletelyVisibleItemPosition: number | null;
}

interface GridLayoutManagerOptions extends LinearLayoutManagerOptions {
  /** Required. At least 1. */
  spanCount: number;
  /** Defaults to `{}`. */
  spanSizes?: Readonly<Record<string, number>>;
}

/**
 * A grid: `spanCount` cells per row (per column when horizontal); a row is as tall as its tallest
 * cell. `stackFromEnd` cannot be `true` on a `GridLayoutManager`: passing `stackFromEnd: true` to
 * the constructor throws a `TypeError`, and assigning `stackFromEnd = true` logs a warning and leaves
 * it `false` (use `reverseLayout` instead).
 */
declare class GridLayoutManager extends LinearLayoutManager {
  /**
   * Throws a `TypeError` without `spanCount` or when `stackFromEnd` is `true`, and a `RangeError`
   * when `spanCount` or a span size is less than 1.
   */
  constructor(options: GridLayoutManagerOptions);
  /** Cells per row. At least 1; less throws a `RangeError`. */
  spanCount: number;
  /**
   * How many cells each kind of item spans, by `viewType`; kinds not listed span 1. A value larger
   * than `spanCount` spans the whole row. Frozen. Defaults to `{}`.
   */
  spanSizes: Readonly<Record<string, number>>;
}

interface StaggeredGridLayoutManagerOptions {
  /** Required. At least 1. */
  spanCount: number;
  /** Defaults to `'vertical'`. */
  orientation?: Orientation;
  /** Defaults to `false`. */
  reverseLayout?: boolean;
  /** Defaults to `'moveItemsBetweenSpans'`. */
  gapStrategy?: GapStrategy;
  /** Defaults to `[]`. */
  fullSpanViewTypes?: readonly string[];
}

/**
 * A staggered grid: `spanCount` columns, each item goes into the currently shortest one. Serves one
 * list at a time.
 */
declare class StaggeredGridLayoutManager {
  /**
   * Throws a `TypeError` without `spanCount` or for a misspelled enum name, and a `RangeError` when
   * `spanCount` is less than 1.
   */
  constructor(options: StaggeredGridLayoutManagerOptions);
  /** Columns (rows when horizontal). At least 1; less throws a `RangeError`. */
  spanCount: number;
  /** Column or row. Defaults to `'vertical'`. */
  orientation: Orientation;
  /** Lays out from the end. Defaults to `false`. */
  reverseLayout: boolean;
  /** Defaults to `'moveItemsBetweenSpans'`. */
  gapStrategy: GapStrategy;
  /** The kinds of items (`viewType`) that span all columns. Frozen. Defaults to `[]`. */
  fullSpanViewTypes: readonly string[];
  /** Per column, the first item at least partly visible (`null` for a column with none). */
  readonly firstVisibleItemPositions: (number | null)[] | null;
  /** Per column, the last item at least partly visible (`null` for a column with none). */
  readonly lastVisibleItemPositions: (number | null)[] | null;
  /** Per column, the first item fully visible (`null` for a column with none). */
  readonly firstCompletelyVisibleItemPositions: (number | null)[] | null;
  /** Per column, the last item fully visible (`null` for a column with none). */
  readonly lastCompletelyVisibleItemPositions: (number | null)[] | null;
  /**
   * Reassigns which column each item is in (use it when content sizes change). Throws an
   * `InvalidStateError` `DOMException` when not on an attached list.
   */
  invalidateSpanAssignments(): void;
}

// ---- Animations ----

/** The insert, remove, move and change animations. Can be shared by several lists. */
declare class DefaultItemAnimator {
  constructor();
  /** In ms. Defaults to `120`. */
  addDuration: number;
  /** In ms. Defaults to `120`. */
  removeDuration: number;
  /** In ms. Defaults to `250`. */
  moveDuration: number;
  /** In ms. Defaults to `250`. */
  changeDuration: number;
  /**
   * Cross-fade when an item keeps its id but changes `viewType` (`rebindItems` refills the same cell
   * and does not animate). Defaults to `true`.
   */
  supportsChangeAnimations: boolean;
}

// ---- RecyclerView ----

/** The event object for each event name on a list. */
interface RecyclerViewEventMap extends ViewEventMap {
  /** The system needs a new kind of cell (dispatched synchronously). */
  'createview': RecyclerViewCreateEvent;
  /** The system fills an item into a cell (dispatched synchronously). */
  'bindview': RecyclerViewBindEvent;
  /** It scrolled. */
  'scroll': RecyclerViewScrollEvent;
  /** `scrollState` changed; read it again. */
  'scrollstatechange': Event;
  /** A drag started. */
  'itemdragstart': RecyclerViewItemEvent;
  /** A frame of a drag. Cancelable. */
  'itemdragmove': RecyclerViewItemOffsetEvent;
  /** A drag ended. */
  'itemdragend': RecyclerViewItemEvent;
  /** A dragged item passed its neighbor. Cancelable. */
  'itemmove': RecyclerViewItemMoveEvent;
  /** A swipe started. */
  'itemswipestart': RecyclerViewItemEvent;
  /** A frame of a swipe. Cancelable. */
  'itemswipemove': RecyclerViewItemOffsetEvent;
  /** A swipe ended. */
  'itemswipeend': RecyclerViewItemEvent;
  /** An item was swiped away. Cancelable. */
  'itemdismiss': RecyclerViewItemDismissEvent;
  /** Synchronous touch interception query before delivering touches to cells. Cancelable. */
  'touchintercept': TouchInterceptEvent;
}

/**
 * A scrolling list that only creates cells for the items on screen and reuses them.
 *
 * ```js
 * const list = new RecyclerView();
 * list.layoutManager = new LinearLayoutManager();
 * list.items = ['a', 'b', 'c'];
 * list.addEventListener('createview', (e) => {
 *   const cell = new TextView();
 *   cell.layout = { width: 'matchParent', height: 48 };
 *   e.view = cell;
 * });
 * list.addEventListener('bindview', (e) => {
 *   if (e.view instanceof TextView) e.view.text = String(e.id);
 * });
 * ```
 */
declare class RecyclerView extends View {
  constructor();

  // ---- State ----

  /** How the items are laid out. `null` lays out nothing. Defaults to `null`. */
  layoutManager: LinearLayoutManager | StaggeredGridLayoutManager | null;
  /**
   * The content. Write a new snapshot and the system works out the inserts, removals and moves by
   * id. Reads back frozen. Throws a `TypeError` for an id that is not a string or an integer, or
   * appears twice. Defaults to `[]`.
   */
  get items(): readonly RecyclerViewItem[];
  set items(value: readonly RecyclerViewItemInit[]);
  /** The insert / remove / move animations; `null` for none. Defaults to the list's own one. */
  itemAnimator: DefaultItemAnimator | RecyclerViewItemAnimator | null;
  /** The list's own size does not depend on its content. Defaults to `false`. */
  hasFixedSize: boolean;
  /** How many off-screen cells are kept ready without refilling. Defaults to `2`. */
  itemViewCacheSize: number;
  /** Where it stops after the finger lifts or a fling. Defaults to `'none'`. */
  snap: Snap;
  /** The directions items can be dragged in; empty means no dragging. Frozen. Defaults to `[]`. */
  dragDirections: readonly ItemTouchDirection[];
  /** The directions items can be swiped away in; empty means no swiping. Frozen. Defaults to `[]`. */
  swipeDirections: readonly ItemTouchDirection[];
  /** The kinds of items (`viewType`) that can be dragged; `null` means all. Frozen. Defaults to `null`. */
  dragViewTypes: readonly string[] | null;
  /** The kinds of items (`viewType`) that can be swiped; `null` means all. Frozen. Defaults to `null`. */
  swipeViewTypes: readonly string[] | null;
  /** A long press starts a drag. Off, only `startDrag()` does. Defaults to `true`. */
  isLongPressDragEnabled: boolean;
  /** Swiping a cell starts a swipe. Off, only `startSwipe()` does. Defaults to `true`. */
  isItemViewSwipeEnabled: boolean;
  /** How far out, 0 to 1 of the cell, a swipe must go to remove the item. Defaults to `0.5`. */
  swipeThreshold: number;
  /** How far past its neighbor, 0 to 1, a drag must go to swap. Defaults to `0.5`. */
  moveThreshold: number;

  // ---- Layout values ----

  /**
   * The item it is stopped at. `null` while free, when `snap` is `'none'`, or with no items. Read
   * it when `scrollstatechange` reports `'idle'`.
   */
  readonly snapPosition: number | null;
  /** `null` while free. Changes come with `scrollstatechange`. */
  readonly scrollState: 'idle' | 'dragging' | 'settling' | null;
  /** How far it has scrolled vertically, in dp; estimated when cells differ in size. `null` while free. */
  readonly verticalScrollOffset: number | null;
  /** The total vertical length of the content, in dp. `null` while free. */
  readonly verticalScrollRange: number | null;
  /** The visible vertical length, in dp. `null` while free. */
  readonly verticalScrollExtent: number | null;
  /** How far it has scrolled horizontally, in dp. `null` while free. */
  readonly horizontalScrollOffset: number | null;
  /** The total horizontal length of the content, in dp. `null` while free. */
  readonly horizontalScrollRange: number | null;
  /** The visible horizontal length, in dp. `null` while free. */
  readonly horizontalScrollExtent: number | null;

  // ---- Actions ----

  /**
   * Moves to an item at the next layout. Without `offset`, scrolls the least distance that shows it
   * fully; with `offset`, puts it at the start, `offset` dp inward. Throws a `RangeError` for a
   * position outside `items`, and an `InvalidStateError` `DOMException` while free.
   */
  scrollToPosition(position: number, options?: { offset?: number }): void;
  /**
   * Scrolls smoothly to an item. Throws a `RangeError` for a position outside `items`, and an
   * `InvalidStateError` `DOMException` while free.
   */
  smoothScrollToPosition(position: number): void;
  /**
   * Scrolls by `dx`, `dy` (dp) on the spot, stopping at the ends. Throws an `InvalidStateError`
   * `DOMException` while free.
   */
  scrollBy(dx: number, dy: number): void;
  /**
   * Scrolls smoothly by `dx`, `dy` (dp). `duration` is in ms; omitted, the system picks it from the
   * distance. Throws an `InvalidStateError` `DOMException` while free.
   */
  smoothScrollBy(dx: number, dy: number, options?: { duration?: number }): void;
  /** Stops a fling or animated scroll. Throws an `InvalidStateError` `DOMException` while free. */
  stopScroll(): void;
  /**
   * Starts dragging a cell, from a drag handle (call it in the handle's `touchstart`). Throws an
   * `InvalidStateError` `DOMException` while free or when the item cannot be dragged, and a
   * `NotFoundError` `DOMException` when the view is not one of this list's cells on screen.
   */
  startDrag(view: View): void;
  /** Starts swiping a cell, from a drag handle. Throws like `startDrag()`. */
  startSwipe(view: View): void;
  /** Which item a cell shows now; `null` while free, or when it is not a cell of this list showing an item. */
  positionOf(view: View): number | null;
  /** The cell showing an item now; `null` while free or when the item is not laid out. */
  viewAt(position: number): View | null;
  /**
   * The content of these items changed (their ids did not): dispatches `bindview` again on their
   * cells. Throws a `NotFoundError` `DOMException` for an id not in `items`.
   */
  rebindItems(ids: readonly RecyclerViewItemId[]): void;

  addEventListener<K extends keyof RecyclerViewEventMap>(
    type: K,
    callback: ((event: RecyclerViewEventMap[K]) => void) | null,
    options?: AddEventListenerOptions,
  ): void;
  addEventListener(type: string, callback: EventListener | null, options?: AddEventListenerOptions): void;
  removeEventListener<K extends keyof RecyclerViewEventMap>(
    type: K,
    callback: ((event: RecyclerViewEventMap[K]) => void) | null,
  ): void;
  removeEventListener(type: string, callback: EventListener | null): void;
}
