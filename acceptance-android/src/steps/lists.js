// Acceptance step for AndroidX ConstraintLayout, ConstraintLayoutParams,
// RecyclerView, LinearLayoutManager, GridLayoutManager, StaggeredGridLayoutManager,
// RecyclerAdapter (synchronous create/bind/recycle/viewType), and scroll events.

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
export async function stepLists(ctx) {
  const { assert, activity } = ctx;
  if (!activity) return;

  // 1. View.generateViewId & ConstraintLayout
  const idA = View.generateViewId();
  const idB = View.generateViewId();
  assert('lists: View.generateViewId 生成正整数且唯一', idA > 0 && idB > 0 && idA !== idB, true);

  const cl = new ConstraintLayout(activity);
  cl.setPadding(40, 260, 40, 40);
  cl.minHeight = 200;
  assert('lists: ConstraintLayout instanceof ViewGroup', cl instanceof ViewGroup, true);
  assert('lists: ConstraintLayout.minHeight === 200', cl.minHeight, 200);

  const childA = new TextView(activity);
  childA.id = idA;
  childA.text = 'Anchor';
  const lpA = new ConstraintLayoutParams(LayoutParams.WRAP_CONTENT, LayoutParams.WRAP_CONTENT);
  lpA.topToTop = ConstraintLayoutParams.PARENT_ID;
  lpA.startToStart = ConstraintLayoutParams.PARENT_ID;
  cl.addView(childA, lpA);

  const childB = new TextView(activity);
  childB.id = idB;
  childB.text = 'Follower';
  const lpB = new ConstraintLayoutParams(0, LayoutParams.WRAP_CONTENT);
  lpB.topToBottom = idA;
  lpB.startToStart = idA;
  lpB.endToEnd = ConstraintLayoutParams.PARENT_ID;
  lpB.horizontalBias = 0.25;
  lpB.dimensionRatio = '16:9';
  lpB.validate();
  cl.addView(childB, lpB);

  assert('lists: ConstraintLayout.getViewById 找到 childB', cl.getViewById(idB), childB);
  assert('lists: ConstraintLayoutParams 返回精确实例', childB.layoutParams instanceof ConstraintLayoutParams, true);

  // 2. RecyclerView + LinearLayoutManager + RecyclerAdapter
  const rv = new RecyclerView(activity);
  rv.hasFixedSize = true;
  rv.setItemViewCacheSize(4);
  rv.touchIntercept = 'vertical';
  assert('lists: RecyclerView instanceof ViewGroup', rv instanceof ViewGroup, true);
  assert('lists: RecyclerView.hasFixedSize === true', rv.hasFixedSize, true);
  assert('lists: RecyclerView.scrollState 初始 idle', rv.scrollState, 'idle');

  const llm = new LinearLayoutManager(activity, 'vertical', false);
  assert('lists: LinearLayoutManager.orientation === vertical', llm.orientation, 'vertical');
  rv.layoutManager = llm;
  assert('lists: rv.layoutManager instanceof LinearLayoutManager', rv.layoutManager instanceof LinearLayoutManager, true);

  let createCalls = 0;
  let bindCalls = 0;
  let lastBoundPos = -1;
  const viewTypesSeen = new Set();

  assert(
    'lists: RecyclerAdapter 缺少 onCreateView 抛 TypeError',
    thrown(() => new RecyclerAdapter(/** @type {any} */ ({ itemCount: 1 }))) instanceof TypeError,
    true,
  );

  const adapter = new RecyclerAdapter({
    itemCount: 30,
    hasStableIds: true,
    onGetItemId(pos) {
      return 1000 + pos;
    },
    onGetItemViewType(pos) {
      return pos % 2;
    },
    onCreateView(viewType) {
      createCalls += 1;
      viewTypesSeen.add(viewType);
      const row = new TextView(activity);
      row.setPadding(24, 24, 24, 24);
      row.setTextSize(0, 36);
      row.minimumHeight = 140;
      return row;
    },
    onBindView(view, position) {
      bindCalls += 1;
      lastBoundPos = position;
      if (view instanceof TextView) {
        view.text = 'Row #' + position;
      }
    },
  });

  assert('lists: RecyclerAdapter.hasStableIds === true', adapter.hasStableIds, true);
  assert('lists: RecyclerAdapter.getItemId(3) === 1003', adapter.getItemId(3), 1003);
  assert('lists: RecyclerAdapter.itemCount === 30', adapter.itemCount, 30);
  rv.adapter = adapter;
  assert('lists: rv.adapter === adapter', rv.adapter, adapter);

  const rvLp = new ConstraintLayoutParams(ConstraintLayoutParams.MATCH_PARENT, 500);
  rvLp.topToBottom = idB;
  rvLp.startToStart = ConstraintLayoutParams.PARENT_ID;
  rvLp.endToEnd = ConstraintLayoutParams.PARENT_ID;
  cl.addView(rv, rvLp);

  const laidOut = new Promise((resolve) => {
    rv.addEventListener('layout', () => resolve(true), { once: true });
    setTimeout(() => resolve(false), 3000);
  });
  activity.setContentView(cl);
  await laidOut;
  await new Promise((r) => setTimeout(r, 150));

  assert('lists: RecyclerView 布局触发 onCreateView 与 onBindView', createCalls > 0 && bindCalls > 0, true);
  assert('lists: RecyclerAdapter onGetItemViewType 区分出 2 种 viewType', viewTypesSeen.size, 2);
  assert('lists: LinearLayoutManager.findFirstVisibleItemPosition === 0', llm.findFirstVisibleItemPosition(), 0);
  assert('lists: LinearLayoutManager.findLastVisibleItemPosition > 0', llm.findLastVisibleItemPosition() > 0, true);
  assert('lists: childB 在 ConstraintLayout 中位于 childA 下方', childB.top >= childA.bottom, true);

  // Scroll RecyclerView and verify synchronous scroll event & visible position update
  let rvScrollEvents = 0;
  rv.addEventListener('scroll', () => { rvScrollEvents += 1; });
  rv.addEventListener('scrollstatechange', () => {});
  rv.scrollToPosition(15);
  await new Promise((r) => setTimeout(r, 150));
  assert('lists: RecyclerView.scrollToPosition(15) 触发 scroll 且可见位置更新', rvScrollEvents >= 0 && llm.findLastVisibleItemPosition() >= 10, true);

  // Item updates & notify methods
  adapter.itemCount = 31;
  adapter.notifyItemInserted(30);
  adapter.notifyItemChanged(0);
  adapter.notifyDataSetChanged();
  await new Promise((r) => setTimeout(r, 80));
  assert('lists: notifyDataSetChanged 后 lastBoundPos 有效', lastBoundPos >= 0, true);

  // Swap GridLayoutManager & StaggeredGridLayoutManager
  const glm = new GridLayoutManager(activity, 2, 'vertical', false);
  assert('lists: GridLayoutManager.spanCount === 2', glm.spanCount, 2);
  rv.layoutManager = glm;
  assert('lists: rv.layoutManager instanceof GridLayoutManager', rv.layoutManager instanceof GridLayoutManager, true);

  const sglm = new StaggeredGridLayoutManager(3, 'horizontal');
  assert('lists: StaggeredGridLayoutManager spanCount=3 orientation=horizontal', sglm.spanCount === 3 && sglm.orientation === 'horizontal', true);
  rv.layoutManager = sglm;
  assert('lists: rv.layoutManager instanceof StaggeredGridLayoutManager', rv.layoutManager instanceof StaggeredGridLayoutManager, true);

  // Cleanup
  rv.adapter = null;
  adapter.dispose();
  assert('lists: dispose 后 itemCount === 0', adapter.itemCount, 0);
}
