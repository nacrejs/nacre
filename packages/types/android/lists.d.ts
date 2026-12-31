// AndroidX ConstraintLayout and RecyclerView type declarations.

declare namespace View {
  function generateViewId(): number;
}

interface ViewEventMap {
  'scrollstatechange': ScrollStateEvent;
}

declare class ScrollStateEvent extends Event {
  constructor(type: string, init?: EventInit & Partial<Pick<ScrollStateEvent, 'state'>>);
  readonly state: RecyclerScrollState;
}

type RecyclerOrientation = 'horizontal' | 'vertical';
type RecyclerScrollState = 'idle' | 'dragging' | 'settling';

declare class ConstraintLayoutParams extends MarginLayoutParams {
  static readonly UNSET: number;
  static readonly PARENT_ID: number;
  static readonly MATCH_CONSTRAINT: number;
  static readonly MATCH_CONSTRAINT_SPREAD: number;
  static readonly MATCH_CONSTRAINT_WRAP: number;
  static readonly MATCH_CONSTRAINT_PERCENT: number;
  static readonly CHAIN_SPREAD: number;
  static readonly CHAIN_SPREAD_INSIDE: number;
  static readonly CHAIN_PACKED: number;
  static readonly HORIZONTAL: number;
  static readonly VERTICAL: number;

  constructor(width: number, height: number);
  constructor(source: LayoutParams);

  leftToLeft: number;
  leftToRight: number;
  rightToLeft: number;
  rightToRight: number;
  topToTop: number;
  topToBottom: number;
  bottomToTop: number;
  bottomToBottom: number;
  startToStart: number;
  startToEnd: number;
  endToStart: number;
  endToEnd: number;
  baselineToBaseline: number;
  circleConstraint: number;
  circleRadius: number;
  circleAngle: number;
  horizontalBias: number;
  verticalBias: number;
  dimensionRatio: string | null;
  horizontalWeight: number;
  verticalWeight: number;
  horizontalChainStyle: number;
  verticalChainStyle: number;
  matchConstraintDefaultWidth: number;
  matchConstraintDefaultHeight: number;
  matchConstraintMinWidth: number;
  matchConstraintMaxWidth: number;
  matchConstraintMinHeight: number;
  matchConstraintMaxHeight: number;
  matchConstraintPercentWidth: number;
  matchConstraintPercentHeight: number;
  constrainedWidth: boolean;
  constrainedHeight: boolean;
  goneLeftMargin: number;
  goneTopMargin: number;
  goneRightMargin: number;
  goneBottomMargin: number;
  goneStartMargin: number;
  goneEndMargin: number;
  orientation: number;
  guideBegin: number;
  guideEnd: number;
  guidePercent: number;
  validate(): void;
}

declare class ConstraintLayout extends ViewGroup {
  constructor(activity: Activity);
  minWidth: number;
  minHeight: number;
  maxWidth: number;
  maxHeight: number;
  optimizationLevel: number;
  getViewById(id: number): View | null;
}

declare class RecyclerLayoutManager {
  protected constructor();
}

declare class LinearLayoutManager extends RecyclerLayoutManager {
  constructor(activity: Activity, orientation?: RecyclerOrientation, reverseLayout?: boolean);
  orientation: RecyclerOrientation;
  reverseLayout: boolean;
  stackFromEnd: boolean;
  findFirstVisibleItemPosition(): number;
  findFirstCompletelyVisibleItemPosition(): number;
  findLastVisibleItemPosition(): number;
  findLastCompletelyVisibleItemPosition(): number;
  scrollToPositionWithOffset(position: number, offset: number): void;
}

declare class GridLayoutManager extends LinearLayoutManager {
  constructor(activity: Activity, spanCount: number, orientation?: RecyclerOrientation, reverseLayout?: boolean);
  spanCount: number;
}

declare class StaggeredGridLayoutManager extends RecyclerLayoutManager {
  constructor(spanCount: number, orientation?: RecyclerOrientation);
  spanCount: number;
  orientation: RecyclerOrientation;
  reverseLayout: boolean;
  scrollToPositionWithOffset(position: number, offset: number): void;
}

interface RecyclerAdapterOptions {
  itemCount?: number;
  hasStableIds?: boolean;
  onCreateView: (viewType: number) => View;
  onBindView: (view: View, position: number) => void;
  onViewRecycled?: ((view: View) => void) | null;
  onGetItemViewType?: ((position: number) => number) | null;
  onGetItemId?: ((position: number) => number) | null;
}

declare class RecyclerAdapter {
  constructor(options: RecyclerAdapterOptions);
  itemCount: number;
  hasStableIds: boolean;
  getItemId(position: number): number;
  notifyDataSetChanged(): void;
  notifyItemChanged(position: number): void;
  notifyItemInserted(position: number): void;
  notifyItemRemoved(position: number): void;
  notifyItemMoved(fromPosition: number, toPosition: number): void;
  notifyItemRangeChanged(positionStart: number, itemCount: number): void;
  notifyItemRangeInserted(positionStart: number, itemCount: number): void;
  notifyItemRangeRemoved(positionStart: number, itemCount: number): void;
  dispose(): void;
}

declare class RecyclerView extends ViewGroup {
  constructor(activity: Activity);
  adapter: RecyclerAdapter | null;
  layoutManager: RecyclerLayoutManager | null;
  hasFixedSize: boolean;
  readonly scrollState: RecyclerScrollState;
  setItemViewCacheSize(size: number): void;
  scrollToPosition(position: number): void;
  smoothScrollToPosition(position: number): void;
  smoothScrollBy(dx: number, dy: number): void;
  stopScroll(): void;
  computeHorizontalScrollOffset(): number;
  computeVerticalScrollOffset(): number;
  computeHorizontalScrollRange(): number;
  computeVerticalScrollRange(): number;
}
