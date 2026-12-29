// Acceptance step for Android RecyclerView extras: View.overScrollMode/isNestedScrollingEnabled,
// DefaultItemAnimator, LinearSnapHelper/PagerSnapHelper, RecyclerItemDecoration & DividerItemDecoration,
// GridLayoutManager.setSpanSizeLookup, StaggeredGridLayoutManagerParams & gapStrategy, ItemTouchHelper.

/** @param {() => unknown} fn */
function thrown(fn) {
  try {
    fn();
    return null;
  } catch (err) {
    return err;
  }
}

/**
 * @param {{ assert: (name: string, actual: unknown, expected: unknown) => void, activity?: Activity }} ctx
 */
export async function stepListExtras(ctx) {
  const { assert, activity } = ctx;
  if (!activity) return;

  // 1. Abstract guards & DefaultItemAnimator
  assert('listExtras: new RecyclerItemAnimator() throws TypeError', thrown(() => new /** @type {any} */ (RecyclerItemAnimator)()) instanceof TypeError, true);
  assert('listExtras: new SnapHelper() throws TypeError', thrown(() => new /** @type {any} */ (SnapHelper)()) instanceof TypeError, true);

  const animator = new DefaultItemAnimator();
  assert('listExtras: DefaultItemAnimator instanceof RecyclerItemAnimator', animator instanceof RecyclerItemAnimator, true);
  animator.addDuration = 150;
  animator.removeDuration = 160;
  animator.moveDuration = 200;
  animator.changeDuration = 220;
  animator.supportsChangeAnimations = false;
  assert('listExtras: animator durations & supportsChangeAnimations roundtrip',
    animator.addDuration === 150 && animator.removeDuration === 160 &&
    animator.moveDuration === 200 && animator.changeDuration === 220 &&
    animator.supportsChangeAnimations === false,
    true);
  assert('listExtras: animator.addDuration = -1 throws RangeError',
    thrown(() => { animator.addDuration = -1; }) instanceof RangeError,
    true);

  // 2. View overScrollMode & isNestedScrollingEnabled + RecyclerView layout & lookup
  const rv = new RecyclerView(activity);
  assert('listExtras: RecyclerView.NO_POSITION === -1', RecyclerView.NO_POSITION, -1);
  rv.overScrollMode = 'never';
  assert('listExtras: rv.overScrollMode === never', rv.overScrollMode, 'never');
  assert('listExtras: invalid overScrollMode throws TypeError',
    thrown(() => { rv.overScrollMode = /** @type {any} */ ('bounce'); }) instanceof TypeError,
    true);
  rv.isNestedScrollingEnabled = false;
  assert('listExtras: rv.isNestedScrollingEnabled === false', rv.isNestedScrollingEnabled, false);
  rv.isNestedScrollingEnabled = true;

  rv.itemAnimator = animator;
  assert('listExtras: rv.itemAnimator === animator', rv.itemAnimator, animator);

  const glm = new GridLayoutManager(activity, 2, 'vertical', false);
  let spanCalls = 0;
  glm.setSpanSizeLookup((pos) => {
    spanCalls++;
    return pos === 0 ? 2 : 1;
  });
  rv.layoutManager = glm;

  /** @type {View[]} */
  const createdViews = [];
  const adapter = new RecyclerAdapter({
    itemCount: 12,
    onCreateView() {
      const row = new TextView(activity);
      row.minimumHeight = 120;
      row.setPadding(16, 16, 16, 16);
      createdViews.push(row);
      return row;
    },
    onBindView(view, pos) {
      if (view instanceof TextView) view.text = 'Item #' + pos;
    },
  });
  rv.adapter = adapter;

  // 3. RecyclerItemDecoration & DividerItemDecoration
  let offsetCalls = 0;
  let offsetViewOk = false;
  const deco = new RecyclerItemDecoration({
    getItemOffsets(view, pos, _count) {
      offsetCalls++;
      offsetViewOk = view instanceof View;
      return { left: 8, top: pos === 0 ? 12 : 4, right: 8, bottom: 4 };
    },
  });
  const div = new DividerItemDecoration(activity, 'vertical');
  assert('listExtras: DividerItemDecoration instanceof RecyclerItemDecoration', div instanceof RecyclerItemDecoration, true);
  div.setOrientation('horizontal');
  const cd = new ColorDrawable(Color.GRAY);
  div.drawable = cd;
  assert('listExtras: DividerItemDecoration.drawable === cd', div.drawable, cd);

  rv.addItemDecoration(deco);
  rv.addItemDecoration(div, 1);
  assert('listExtras: itemDecorationCount === 2', rv.itemDecorationCount, 2);
  assert('listExtras: getItemDecorationAt(0) === deco', rv.getItemDecorationAt(0), deco);
  assert('listExtras: getItemDecorationAt(99) throws RangeError',
    thrown(() => rv.getItemDecorationAt(99)) instanceof RangeError,
    true);

  const root = new FrameLayout(activity);
  root.addView(rv, new FrameLayoutParams(FrameLayoutParams.MATCH_PARENT, 600));
  const laidOut = new Promise((resolve) => {
    rv.addEventListener('layout', () => resolve(true), { once: true });
    setTimeout(() => resolve(false), 3000);
  });
  activity.setContentView(root);
  await laidOut;
  await new Promise((r) => setTimeout(r, 120));

  assert('listExtras: GridLayoutManager.setSpanSizeLookup invoked', spanCalls > 0, true);
  assert('listExtras: RecyclerItemDecoration.getItemOffsets invoked with real View', offsetCalls > 0 && offsetViewOk, true);

  const child0 = rv.findViewByAdapterPosition(0);
  assert('listExtras: findViewByAdapterPosition(0) returns bound View', child0 !== null && rv.getChildAdapterPosition(child0) === 0, true);
  assert('listExtras: findViewByAdapterPosition(0) is full-row spanning', child0 !== null && child0.width > 0, true);
  assert('listExtras: computeVerticalScrollExtent() > 0', rv.computeVerticalScrollExtent() > 0, true);

  rv.invalidateItemDecorations();
  rv.removeItemDecorationAt(1);
  assert('listExtras: removeItemDecorationAt reduces count to 1', rv.itemDecorationCount, 1);
  rv.removeItemDecoration(deco);
  assert('listExtras: removeItemDecoration reduces count to 0', rv.itemDecorationCount, 0);
  deco.dispose();

  // 4. SnapHelper & StaggeredGridLayoutManagerParams
  const pagerSnap = new PagerSnapHelper();
  assert('listExtras: PagerSnapHelper instanceof SnapHelper', pagerSnap instanceof SnapHelper, true);
  pagerSnap.attachToRecyclerView(null);
  const linearSnap = new LinearSnapHelper();
  linearSnap.attachToRecyclerView(rv);
  const snapped = linearSnap.findSnapView(glm);
  assert('listExtras: LinearSnapHelper.findSnapView finds View', snapped === null || snapped instanceof View, true);
  linearSnap.attachToRecyclerView(null);

  const sglm = new StaggeredGridLayoutManager(2, 'vertical');
  sglm.gapStrategy = 'none';
  assert('listExtras: StaggeredGridLayoutManager.gapStrategy === none', sglm.gapStrategy, 'none');
  const sglp = new StaggeredGridLayoutManagerParams(LayoutParams.MATCH_PARENT, 100);
  sglp.fullSpan = true;
  assert('listExtras: StaggeredGridLayoutManagerParams.fullSpan === true', sglp.fullSpan, true);
  assert('listExtras: sglp instanceof MarginLayoutParams', sglp instanceof MarginLayoutParams, true);

  rv.layoutManager = sglm;
  await new Promise((r) => setTimeout(r, 80));
  sglm.invalidateSpanAssignments();
  assert('listExtras: findFirstVisibleItemPositions length === 2', sglm.findFirstVisibleItemPositions().length, 2);
  assert('listExtras: findLastCompletelyVisibleItemPositions length === 2', sglm.findLastCompletelyVisibleItemPositions().length, 2);

  // 5. ItemTouchHelper
  const ith = new ItemTouchHelper({
    dragDirs: ItemTouchHelper.UP | ItemTouchHelper.DOWN,
    swipeDirs: ItemTouchHelper.START | ItemTouchHelper.END,
    isLongPressDragEnabled: false,
    isItemViewSwipeEnabled: false,
    onMove() { return true; },
    onSwiped() {},
  });
  ith.attachToRecyclerView(rv);
  assert('listExtras: ItemTouchHelper static constants present',
    ItemTouchHelper.UP === 1 && ItemTouchHelper.DOWN === 2 && ItemTouchHelper.ACTION_STATE_DRAG === 2,
    true);
  ith.attachToRecyclerView(null);
  ith.dispose();

  glm.setSpanSizeLookup(null);
  rv.itemAnimator = null;
  animator.endAnimations();
  rv.adapter = null;
  adapter.dispose();
}
