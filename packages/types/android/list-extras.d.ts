// Type definitions for RecyclerView extras: ItemAnimator, SnapHelper, ItemDecoration,
// DividerItemDecoration, GridLayoutManager.SpanSizeLookup, StaggeredGridLayoutManager extras,
// ItemTouchHelper, and View overScrollMode / isNestedScrollingEnabled.

type ViewOverScrollMode = 'always' | 'ifContentScrolls' | 'never';
type StaggeredGapStrategy = 'none' | 'moveItemsBetweenSpans';

interface View {
  overScrollMode: ViewOverScrollMode;
  isNestedScrollingEnabled: boolean;
}

declare class RecyclerItemAnimator {
  protected constructor();
  addDuration: number;
  removeDuration: number;
  moveDuration: number;
  changeDuration: number;
  readonly isRunning: boolean;
  endAnimations(): void;
}

declare class DefaultItemAnimator extends RecyclerItemAnimator {
  constructor();
  supportsChangeAnimations: boolean;
}

declare class SnapHelper {
  protected constructor();
  attachToRecyclerView(recyclerView: RecyclerView | null): void;
  findSnapView(layoutManager: RecyclerLayoutManager): View | null;
}

declare class LinearSnapHelper extends SnapHelper {
  constructor();
}

declare class PagerSnapHelper extends SnapHelper {
  constructor();
}

interface RecyclerItemOffsets {
  left?: number;
  top?: number;
  right?: number;
  bottom?: number;
}

interface RecyclerItemDecorationOptions extends RecyclerItemOffsets {
  getItemOffsets?: ((view: View, position: number, itemCount: number) => RecyclerItemOffsets | null | undefined) | null;
}

declare class RecyclerItemDecoration {
  constructor(options?: RecyclerItemDecorationOptions | null);
  setOffsets(offsets: RecyclerItemOffsets): void;
  dispose(): void;
}

declare class DividerItemDecoration extends RecyclerItemDecoration {
  constructor(activity: Activity, orientation?: RecyclerOrientation);
  setOrientation(orientation: RecyclerOrientation): void;
  drawable: Drawable | null;
}

declare class StaggeredGridLayoutManagerParams extends MarginLayoutParams {
  constructor(width: number, height: number);
  constructor(source: LayoutParams);
  fullSpan: boolean;
}

interface GridLayoutManager {
  setSpanSizeLookup(lookup: ((position: number) => number) | null): void;
}

interface StaggeredGridLayoutManager {
  gapStrategy: StaggeredGapStrategy;
  invalidateSpanAssignments(): void;
  findFirstVisibleItemPositions(): number[];
  findFirstCompletelyVisibleItemPositions(): number[];
  findLastVisibleItemPositions(): number[];
  findLastCompletelyVisibleItemPositions(): number[];
}

declare namespace RecyclerView {
  const NO_POSITION: number;
}

interface RecyclerView {
  itemAnimator: RecyclerItemAnimator | null;
  readonly isAnimating: boolean;
  readonly itemDecorationCount: number;
  addItemDecoration(decoration: RecyclerItemDecoration, index?: number): void;
  removeItemDecoration(decoration: RecyclerItemDecoration): void;
  removeItemDecorationAt(index: number): void;
  getItemDecorationAt(index: number): RecyclerItemDecoration;
  invalidateItemDecorations(): void;
  getChildAdapterPosition(view: View): number;
  findViewByAdapterPosition(position: number): View | null;
  computeHorizontalScrollExtent(): number;
  computeVerticalScrollExtent(): number;
}

interface ItemTouchHelperOptions {
  dragDirs?: number | ((recyclerView: RecyclerView, view: View) => number);
  swipeDirs?: number | ((recyclerView: RecyclerView, view: View) => number);
  isLongPressDragEnabled?: boolean;
  isItemViewSwipeEnabled?: boolean;
  onMove?: ((recyclerView: RecyclerView, sourceView: View, targetView: View, fromPosition: number, toPosition: number) => boolean) | null;
  onSwiped?: ((view: View, direction: number, position: number) => void) | null;
  onSelectedChanged?: ((view: View | null, actionState: number) => void) | null;
  clearView?: ((recyclerView: RecyclerView, view: View) => void) | null;
}

declare class ItemTouchHelper {
  static readonly UP: number;
  static readonly DOWN: number;
  static readonly LEFT: number;
  static readonly RIGHT: number;
  static readonly START: number;
  static readonly END: number;
  static readonly ACTION_STATE_IDLE: number;
  static readonly ACTION_STATE_SWIPE: number;
  static readonly ACTION_STATE_DRAG: number;

  constructor(options: ItemTouchHelperOptions);
  attachToRecyclerView(recyclerView: RecyclerView | null): void;
  startDrag(view: View): void;
  startSwipe(view: View): void;
  dispose(): void;
}
