// Lists: RecyclerView and its three layout managers (LinearLayoutManager, GridLayoutManager,
// StaggeredGridLayoutManager), the add / remove / move animations (DefaultItemAnimator), the cell
// events createview / bindview, the scroll events scroll / scrollstatechange.
//
// Following the general rules for binding classes and the decisions for the list step:
// - The content is a snapshot: items is an array of ids (strings or integers), or of { id, viewType
//   }. Write a new one and the system works out the additions, removals and moves by id and animates
//   them; reading gives back the one written (frozen). A wrong type or a duplicate id throws
//   TypeError and leaves the value unchanged (as with iOS snapshots).
// - Cells are created by JS: when the system needs a new kind of cell it dispatches createview
//   synchronously, and the listener writes the view it built into e.view; when an item is to be
//   filled into a cell it dispatches bindview synchronously. A cell's parent is the list, and the
//   list holds the cells it created. When an id stays the same but its content changed, use
//   rebindItems(ids).
// - RecyclerView is a View, not a ViewGroup: there is no addView, the system places the child
//   views.
// - Layout managers can be constructed with options as arguments; a layout manager serves only one
//   list at a time. Layout values (which items are visible) are null while free.
// - Scrolling has no absolute position: scrollToPosition / scrollBy are actions and throw
//   InvalidStateError while free; the scroll event carries how far this scroll went (dx, dy, dp).
//   scrollState is a layout value.
// - Lengths are dp, durations milliseconds. A wrong type throws TypeError, out of range throws
//   RangeError; a misspelled enum name (on a property) logs a warning and leaves the value unchanged.
//
// The middle part attaches the list to the screen: scrolls from code, taps a cell, swipes once with
// a finger (adb swipe), changes the layout manager, detaches and puts it back, and finally changes
// the phone's display density once (restored when the script exits), with cell heights kept in dp.
//
// This phone (Pixel 6) is 420 dpi, 1 dp = 2.625 pixels. All lengths below are multiples of 8 (8 dp
// is exactly 21 pixels), so the position assertions are not affected by rounding.

/**
 * What was thrown: "没抛" (not thrown) if nothing was thrown, otherwise the error's name
 * @param {() => unknown} fn
 */
function thrown(fn) {
  try {
    fn();
    return '没抛';
  } catch (err) {
    return err instanceof Error ? err.name : typeof err;
  }
}

/**
 * Runs fn and collects the warnings logged meanwhile (the first argument of console.warn), joined
 * with ' | '; an empty string if there were none
 * @param {() => unknown} fn
 */
function warnings(fn) {
  const original = console.warn;
  /** @type {string[]} */
  const seen = [];
  console.warn = (/** @type {unknown} */ first) => { seen.push(String(first)); };
  try {
    fn();
  } finally {
    console.warn = original;
  }
  return seen.join(' | ');
}

/** @param {number} ms */
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

/**
 * Waits until check() is true, for at most ms milliseconds; returns the result of the last check().
 * A check that throws counts as false
 * @param {() => boolean} check
 * @param {number} ms
 */
async function until(check, ms) {
  const safe = () => { try { return check(); } catch { return false; } };
  const start = Date.now();
  while (!safe() && Date.now() - start < ms) await sleep(20);
  return safe();
}

/**
 * a and b differ by no more than tolerance
 * @param {unknown} a
 * @param {number} b
 * @param {number} tolerance
 */
const near = (a, b, tolerance) => typeof a === 'number' && Math.abs(a - b) <= tolerance;

// Cell heights (dp): 64 for ordinary cells, 128 for big ones
const ROW = 64;
const BIG = 128;
// Padding left above the list (to clear the status bar)
const TOP = 128;

/** @param {import("../main.js").StepContext} ctx */
export async function stepList(ctx) {
  const { assert } = ctx;
  const activity = /** @type {Activity} */ (ctx.activity);
  /** @type {any} Used where the type is deliberately wrong, and for members that have no type definitions yet */
  let bad;
  /** @type {any} */
  const g = globalThis;

  // ===== Classes =====
  console.log('  --- 列表：类 ---');
  for (const name of ['RecyclerView', 'LinearLayoutManager', 'GridLayoutManager', 'StaggeredGridLayoutManager',
                      'DefaultItemAnimator', 'RecyclerViewCreateEvent', 'RecyclerViewBindEvent', 'RecyclerViewScrollEvent']) {
    assert(name + ' 在全局', typeof g[name], 'function');
  }
  if (typeof g.RecyclerView !== 'function') return;
  /** @type {any} */
  const list = new g.RecyclerView();
  assert('new RecyclerView() 不收参数，建出来是自由的', list.activity, null);
  assert('RecyclerView 是 View', list instanceof View, true);
  assert('RecyclerView 不是 ViewGroup（子视图由系统放）', list instanceof ViewGroup, false);
  for (const name of ['addView', 'removeView', 'removeAllViews', 'children', 'contentView']) {
    assert('RecyclerView 没有 ' + name, name in list, false);
  }
  // The Adapter family replaced by the snapshot and the two events, setters turned into state and
  // events, and what only comes in the second step
  for (const name of ['adapter', 'setAdapter', 'getAdapter', 'swapAdapter', 'notifyDataSetChanged',
                      'setLayoutManager', 'getLayoutManager', 'setItemAnimator', 'addOnScrollListener',
                      'clearOnScrollListeners', 'setHasFixedSize', 'setItemViewCacheSize', 'setRecycledViewPool',
                      'getRecycledViewPool', 'findViewHolderForAdapterPosition', 'getChildAdapterPosition',
                      'getItemDecorationAt', 'onFlingListener', 'setOnFlingListener']) {
    assert('RecyclerView 没有 ' + name, name in list, false);
  }
  class MyList extends g.RecyclerView {}
  assert('RecyclerView 能在 JS 里继承', new MyList() instanceof g.RecyclerView, true);

  // ===== A free list: state =====
  console.log('  --- 列表：状态（自由）---');
  assert('items 默认是空数组', Array.isArray(list.items) && list.items.length === 0, true);
  assert('items 读出来是冻结的', Object.isFrozen(list.items), true);
  assert('layoutManager 默认 null（照 Android：没设就什么都不排）', list.layoutManager, null);
  assert('itemAnimator 默认是一个 DefaultItemAnimator', list.itemAnimator instanceof g.DefaultItemAnimator, true);
  assert('itemAnimator 每次读是同一个', list.itemAnimator === list.itemAnimator, true);
  assert('hasFixedSize 默认 false', list.hasFixedSize, false);
  assert('itemViewCacheSize 默认 2', list.itemViewCacheSize, 2);

  // items: the snapshot
  const rawB = { id: 'b', viewType: 'big' };
  const raw = ['a', 7, rawB, { id: 'c' }];
  list.items = raw;
  const got = list.items;
  assert('items 写读：长度', got.length, 4);
  assert('items 写读：字符串 id 原样', got[0], 'a');
  assert('items 写读：整数 id 原样', got[1], 7);
  assert('items 写读：{ id, viewType } 的 id', got[2].id, 'b');
  assert('items 写读：{ id, viewType } 的 viewType', got[2].viewType, 'big');
  assert('items 里的对象是拷贝，不是写进去的那个', got[2] !== rawB, true);
  assert('items 里的对象也是冻结的', Object.isFrozen(got[2]), true);
  assert('只给 id 的对象：viewType 是 default', got[3].viewType, 'default');
  assert('items 没再写时每次读是同一个数组', list.items === got, true);
  raw.push('later');
  assert('写进去之后再改原来的数组，items 不变', list.items.length, 4);
  list.items = [{ id: 'v', viewType: 5 }];
  assert('viewType 照 String() 转', list.items[0].viewType, '5');
  list.items = new Set(['s1', 's2']);
  assert('items 收能迭代的对象（照 Web IDL 的 sequence）', list.items.join(','), 's1,s2');
  list.items = ['1', 1];
  assert("字符串 '1' 和整数 1 是两个 id", list.items.length, 2);
  list.items = [-3, 0];
  assert('负整数和 0 也是 id', list.items.join(','), '-3,0');
  const kept = list.items;
  for (const [label, value] of /** @type {[string, any][]} */ ([
    ['字符串', 'abc'], ['null', null], ['数', 5], ['里面有 null', [null]], ['小数 id', [1.5]],
    ['NaN', [NaN]], ['Infinity', [Infinity]], ['布尔', [true]], ['没有 id 的对象', [{}]],
    ['id 是 null', [{ id: null }]], ['id 是小数', [{ id: 2.5 }]], ['id 重复', ['a', 'b', 'a']],
    ['对象和字符串的 id 重复', [{ id: 'a' }, 'a']], ['整数 id 重复', [3, 3]],
  ])) {
    assert('items 写' + label + '抛 TypeError', thrown(() => { list.items = value; }), 'TypeError');
  }
  assert('写错之后 items 不变', list.items === kept, true);
  let duplicateMessage = '';
  try { list.items = ['x', 'x']; } catch (err) { duplicateMessage = err instanceof Error ? err.message : ''; }
  assert('id 重复的报错说出是哪个 id', duplicateMessage.includes('"x"') && duplicateMessage.includes('more than once'), true);

  // layoutManager: serves only one list at a time
  const lm = new g.LinearLayoutManager();
  list.layoutManager = lm;
  assert('layoutManager 写读是同一个', list.layoutManager === lm, true);
  bad = {};
  assert('layoutManager 写普通对象抛 TypeError', thrown(() => { list.layoutManager = bad; }), 'TypeError');
  assert('写错之后 layoutManager 不变', list.layoutManager === lm, true);
  /** @type {any} */
  const other = new g.RecyclerView();
  assert('同一个排列方式给第二个列表抛 InvalidStateError', thrown(() => { other.layoutManager = lm; }), 'InvalidStateError');
  assert('抛了之后第二个列表还是 null', other.layoutManager, null);
  list.layoutManager = undefined;
  assert('layoutManager 写 undefined 是 null', list.layoutManager, null);
  other.layoutManager = lm;
  assert('第一个列表放开之后第二个能用', other.layoutManager === lm, true);
  other.layoutManager = null;
  list.layoutManager = lm;

  // itemAnimator: can be shared by several lists
  const anim = new g.DefaultItemAnimator();
  list.itemAnimator = anim;
  other.itemAnimator = anim;
  assert('同一个 DefaultItemAnimator 能给两个列表', list.itemAnimator === anim && other.itemAnimator === anim, true);
  list.itemAnimator = null;
  assert('itemAnimator 写 null：没有增删动画', list.itemAnimator, null);
  bad = {};
  assert('itemAnimator 写普通对象抛 TypeError', thrown(() => { list.itemAnimator = bad; }), 'TypeError');
  list.itemAnimator = anim;

  bad = 1;
  list.hasFixedSize = bad;
  assert('hasFixedSize 照 Boolean() 转', list.hasFixedSize, true);
  bad = '';
  list.hasFixedSize = bad;
  assert("hasFixedSize 写 '' 是 false", list.hasFixedSize, false);
  bad = '5';
  list.itemViewCacheSize = bad;
  assert("itemViewCacheSize 写 '5' 照 Number()", list.itemViewCacheSize, 5);
  list.itemViewCacheSize = 3.9;
  assert('itemViewCacheSize 向零取整', list.itemViewCacheSize, 3);
  assert('itemViewCacheSize 写负数抛 RangeError', thrown(() => { list.itemViewCacheSize = -1; }), 'RangeError');
  bad = 'x';
  assert("itemViewCacheSize 写 'x' 抛 TypeError", thrown(() => { list.itemViewCacheSize = bad; }), 'TypeError');
  assert('写错之后 itemViewCacheSize 不变', list.itemViewCacheSize, 3);
  list.itemViewCacheSize = 2;

  // Layout values: null while free
  for (const name of ['scrollState', 'verticalScrollOffset', 'verticalScrollRange', 'verticalScrollExtent',
                      'horizontalScrollOffset', 'horizontalScrollRange', 'horizontalScrollExtent']) {
    assert(name + ' 自由时是 null', list[name], null);
  }

  // ===== A free list: actions =====
  console.log('  --- 列表：动作（自由）---');
  list.items = ['a', 'b', 'c'];
  assert('scrollToPosition() 少参数抛 TypeError', thrown(() => list.scrollToPosition()), 'TypeError');
  assert("scrollToPosition('x') 抛 TypeError", thrown(() => list.scrollToPosition('x')), 'TypeError');
  assert('scrollToPosition 超出 items 的范围抛 RangeError', thrown(() => list.scrollToPosition(3)), 'RangeError');
  assert('scrollToPosition(-1) 抛 RangeError', thrown(() => list.scrollToPosition(-1)), 'RangeError');
  assert("scrollToPosition 的 offset 写 'x' 抛 TypeError", thrown(() => list.scrollToPosition(0, { offset: 'x' })), 'TypeError');
  assert('scrollToPosition 自由时抛 InvalidStateError', thrown(() => list.scrollToPosition(0)), 'InvalidStateError');
  assert('smoothScrollToPosition 超出范围抛 RangeError', thrown(() => list.smoothScrollToPosition(5)), 'RangeError');
  assert('smoothScrollToPosition 自由时抛 InvalidStateError', thrown(() => list.smoothScrollToPosition(0)), 'InvalidStateError');
  assert('scrollBy 少参数抛 TypeError', thrown(() => list.scrollBy(0)), 'TypeError');
  assert("scrollBy('x', 1) 抛 TypeError", thrown(() => list.scrollBy('x', 1)), 'TypeError');
  assert('scrollBy 自由时抛 InvalidStateError', thrown(() => list.scrollBy(0, 10)), 'InvalidStateError');
  assert('smoothScrollBy 的 duration 是负数抛 RangeError', thrown(() => list.smoothScrollBy(0, 10, { duration: -1 })), 'RangeError');
  assert('smoothScrollBy 自由时抛 InvalidStateError', thrown(() => list.smoothScrollBy(0, 10)), 'InvalidStateError');
  assert('stopScroll 自由时抛 InvalidStateError', thrown(() => list.stopScroll()), 'InvalidStateError');
  assert('positionOf 自由时是 null', list.positionOf(new TextView()), null);
  assert("positionOf('x') 抛 TypeError", thrown(() => list.positionOf('x')), 'TypeError');
  assert('viewAt 自由时是 null', list.viewAt(0), null);
  assert("viewAt('x') 抛 TypeError", thrown(() => list.viewAt('x')), 'TypeError');
  assert('viewAt 超出范围是 null', list.viewAt(99), null);
  // The data changing has nothing to do with being attached: with no cells it does nothing
  assert('rebindItems 自由时不抛', thrown(() => list.rebindItems(['a'])), '没抛');
  assert("rebindItems('a') 抛 TypeError（要数组）", thrown(() => list.rebindItems('a')), 'TypeError');
  assert('rebindItems 少参数抛 TypeError', thrown(() => list.rebindItems()), 'TypeError');
  assert('rebindItems 不在 items 里的 id 抛 NotFoundError', thrown(() => list.rebindItems(['nope'])), 'NotFoundError');

  // ===== Layout managers and animation (free) =====
  console.log('  --- 列表：排列方式 ---');
  const llm = new g.LinearLayoutManager();
  assert('LinearLayoutManager.orientation 默认 vertical', llm.orientation, 'vertical');
  assert('reverseLayout 默认 false', llm.reverseLayout, false);
  assert('stackFromEnd 默认 false', llm.stackFromEnd, false);
  assert('initialPrefetchItemCount 默认 2', llm.initialPrefetchItemCount, 2);
  assert('recycleChildrenOnDetach 默认 false', llm.recycleChildrenOnDetach, false);
  assert('smoothScrollbarEnabled 默认 true', llm.smoothScrollbarEnabled, true);
  for (const name of ['firstVisibleItemPosition', 'lastVisibleItemPosition',
                      'firstCompletelyVisibleItemPosition', 'lastCompletelyVisibleItemPosition']) {
    assert(name + ' 不在挂着的列表上时是 null', llm[name], null);
  }
  bad = 1;
  const llm2 = new g.LinearLayoutManager({ orientation: 'horizontal', reverseLayout: bad, stackFromEnd: true });
  assert('options 的 orientation', llm2.orientation, 'horizontal');
  assert('options 的 reverseLayout 照 Boolean() 转', llm2.reverseLayout, true);
  assert('options 的 stackFromEnd', llm2.stackFromEnd, true);
  assert('new LinearLayoutManager(null) 是空的 options', new g.LinearLayoutManager(null).orientation, 'vertical');
  assert('options 不是对象抛 TypeError', thrown(() => new g.LinearLayoutManager(5)), 'TypeError');
  assert('构造时 orientation 写错抛 TypeError', thrown(() => new g.LinearLayoutManager({ orientation: 'diagonal' })), 'TypeError');
  const llmWarn = warnings(() => { llm.orientation = 'diagonal'; });
  assert('属性写错的 orientation 打警告', llmWarn.includes('diagonal') && llmWarn.includes('horizontal / vertical'), true);
  assert('写错之后 orientation 不变', llm.orientation, 'vertical');
  llm.initialPrefetchItemCount = 4.5;
  assert('initialPrefetchItemCount 向零取整', llm.initialPrefetchItemCount, 4);
  assert('initialPrefetchItemCount 写负数抛 RangeError', thrown(() => { llm.initialPrefetchItemCount = -1; }), 'RangeError');
  bad = 'x';
  assert("initialPrefetchItemCount 写 'x' 抛 TypeError", thrown(() => { llm.initialPrefetchItemCount = bad; }), 'TypeError');
  for (const name of ['setOrientation', 'getOrientation', 'findFirstVisibleItemPosition', 'scrollToPositionWithOffset',
                      'canScrollVertically', 'generateDefaultLayoutParams', 'onLayoutChildren']) {
    assert('LinearLayoutManager 没有 ' + name, name in llm, false);
  }

  assert('GridLayoutManager 不给 spanCount 抛 TypeError', thrown(() => new g.GridLayoutManager()), 'TypeError');
  assert('GridLayoutManager 的 spanCount 小于 1 抛 RangeError', thrown(() => new g.GridLayoutManager({ spanCount: 0 })), 'RangeError');
  assert("GridLayoutManager 的 spanCount 写 'x' 抛 TypeError", thrown(() => new g.GridLayoutManager({ spanCount: 'x' })), 'TypeError');
  const glm = new g.GridLayoutManager({ spanCount: 3 });
  assert('GridLayoutManager.spanCount', glm.spanCount, 3);
  assert('GridLayoutManager 是 LinearLayoutManager', glm instanceof g.LinearLayoutManager, true);
  assert('GridLayoutManager.orientation 默认 vertical', glm.orientation, 'vertical');
  assert('spanCount 写 0 抛 RangeError', thrown(() => { glm.spanCount = 0; }), 'RangeError');
  bad = '4';
  glm.spanCount = bad;
  assert("spanCount 写 '4' 照 Number()", glm.spanCount, 4);
  assert('GridLayoutManager 没有 setSpanSizeLookup（第二步）', 'setSpanSizeLookup' in glm || 'spanSizeLookup' in glm, false);
  assert('GridLayoutManager 构造传 stackFromEnd: true 抛 TypeError',
         thrown(() => new g.GridLayoutManager({ spanCount: 2, stackFromEnd: true })), 'TypeError');
  const stackWarn = warnings(() => { glm.stackFromEnd = true; });
  assert('GridLayoutManager 属性写 stackFromEnd = true 打警告、保持 false',
         stackWarn.includes('stackFromEnd') && glm.stackFromEnd === false, true);

  assert('StaggeredGridLayoutManager 不给 spanCount 抛 TypeError', thrown(() => new g.StaggeredGridLayoutManager()), 'TypeError');
  assert('StaggeredGridLayoutManager 的 spanCount 小于 1 抛 RangeError',
         thrown(() => new g.StaggeredGridLayoutManager({ spanCount: 0 })), 'RangeError');
  assert('构造时 gapStrategy 写错抛 TypeError',
         thrown(() => new g.StaggeredGridLayoutManager({ spanCount: 2, gapStrategy: 'bad' })), 'TypeError');
  const sglm = new g.StaggeredGridLayoutManager({ spanCount: 2 });
  assert('StaggeredGridLayoutManager 不是 LinearLayoutManager', sglm instanceof g.LinearLayoutManager, false);
  assert('StaggeredGridLayoutManager.spanCount', sglm.spanCount, 2);
  assert('StaggeredGridLayoutManager.orientation 默认 vertical', sglm.orientation, 'vertical');
  assert('StaggeredGridLayoutManager.reverseLayout 默认 false', sglm.reverseLayout, false);
  assert('gapStrategy 默认 moveItemsBetweenSpans', sglm.gapStrategy, 'moveItemsBetweenSpans');
  sglm.gapStrategy = 'none';
  assert('gapStrategy 写读', sglm.gapStrategy, 'none');
  const gapWarn = warnings(() => { sglm.gapStrategy = 'bad'; });
  assert('gapStrategy 写错打警告、值不变', gapWarn.includes('bad') && sglm.gapStrategy === 'none', true);
  sglm.gapStrategy = 'moveItemsBetweenSpans';
  for (const name of ['firstVisibleItemPositions', 'lastVisibleItemPositions',
                      'firstCompletelyVisibleItemPositions', 'lastCompletelyVisibleItemPositions']) {
    assert('瀑布流的 ' + name + ' 不在挂着的列表上时是 null', sglm[name], null);
  }
  assert('invalidateSpanAssignments 不在挂着的列表上抛 InvalidStateError',
         thrown(() => sglm.invalidateSpanAssignments()), 'InvalidStateError');

  const da = new g.DefaultItemAnimator();
  assert('addDuration 默认 120', da.addDuration, 120);
  assert('removeDuration 默认 120', da.removeDuration, 120);
  assert('moveDuration 默认 250', da.moveDuration, 250);
  assert('changeDuration 默认 250', da.changeDuration, 250);
  assert('supportsChangeAnimations 默认 true', da.supportsChangeAnimations, true);
  da.addDuration = 300;
  assert('addDuration 写读（毫秒）', da.addDuration, 300);
  assert('addDuration 写负数抛 RangeError', thrown(() => { da.addDuration = -1; }), 'RangeError');
  bad = 'x';
  assert("moveDuration 写 'x' 抛 TypeError", thrown(() => { da.moveDuration = bad; }), 'TypeError');
  for (const name of ['setAddDuration', 'animateAdd', 'endAnimations', 'runPendingAnimations']) {
    assert('DefaultItemAnimator 没有 ' + name, name in da, false);
  }

  // Event classes: can be constructed, fields are read-only; createview's view is writable
  const tv = new TextView();
  const bindEvent = new g.RecyclerViewBindEvent('bindview', { view: tv, id: 'a', position: 2, viewType: 'default' });
  assert('RecyclerViewBindEvent 的字段', [bindEvent.view === tv, bindEvent.id, bindEvent.position, bindEvent.viewType].join(','),
         'true,a,2,default');
  assert('RecyclerViewBindEvent 不给 init 抛 TypeError',
         thrown(() => new /** @type {any} */ (g.RecyclerViewBindEvent)('bindview')), 'TypeError');
  assert('RecyclerViewBindEvent 缺少 id 抛 TypeError',
         thrown(() => new /** @type {any} */ (g.RecyclerViewBindEvent)('bindview', {})), 'TypeError');
  assert('RecyclerViewBindEvent 的 id 给对象抛 TypeError',
         thrown(() => new g.RecyclerViewBindEvent('bindview', { id: /** @type {any} */ ({}) })), 'TypeError');
  assert('RecyclerViewBindEvent 的 id 给小数抛 TypeError',
         thrown(() => new g.RecyclerViewBindEvent('bindview', { id: 1.5 })), 'TypeError');
  const createEvent = new g.RecyclerViewCreateEvent('createview', { viewType: 'big' });
  assert('RecyclerViewCreateEvent.view 默认 null', createEvent.view, null);
  createEvent.view = tv;
  assert('RecyclerViewCreateEvent.view 可写', createEvent.view === tv, true);
  assert("RecyclerViewCreateEvent.view 写 'x' 抛 TypeError", thrown(() => { createEvent.view = 'x'; }), 'TypeError');
  const holder = new LinearLayout();
  const inTree = new TextView();
  holder.addView(inTree);
  assert('RecyclerViewCreateEvent.view 写有父视图的视图抛 HierarchyRequestError',
         thrown(() => { createEvent.view = inTree; }), 'HierarchyRequestError');
  const scrollEvent = new g.RecyclerViewScrollEvent('scroll', { dx: 1, dy: 2.5 });
  assert('RecyclerViewScrollEvent 的字段', scrollEvent.dx + ',' + scrollEvent.dy, '1,2.5');

  // ===== Attach =====
  console.log('  --- 列表：挂上 ---');
  const ids = Array.from({ length: 100 }, (_, i) => 'i' + i);
  /** @type {any} */
  const rv = new g.RecyclerView();
  rv.paddingTop = TOP;
  const vlm = new g.LinearLayoutManager();
  rv.layoutManager = vlm;
  rv.items = ids;
  /** @type {any[]} */
  const created = [];
  /** @type {{ id: unknown, position: number, view: any, viewType: string, isClass: boolean }[]} */
  const binds = [];
  /** @type {string[]} */
  const order = [];
  /** @type {any} */
  let firstCreate = null;
  /** @type {string[]} */
  const strictErrors = [];
  let clicked = '';
  rv.addEventListener('createview', (/** @type {any} */ e) => {
    order.push('create');
    if (firstCreate === null) {
      firstCreate = { isClass: e instanceof g.RecyclerViewCreateEvent, viewType: e.viewType, view: e.view,
                      cancelable: e.cancelable, attached: rv.activity === activity };
    }
    if (e.viewType === 'empty') return;
    if (e.viewType === 'strict') {
      strictErrors.push(thrown(() => { e.view = 'x'; }));
      strictErrors.push(thrown(() => { e.view = rv.viewAt(0) ?? inTree; }));
    }
    const cell = new TextView();
    cell.layout = { width: 'matchParent', height: e.viewType === 'big' ? BIG : ROW };
    cell.addEventListener('click', () => { clicked = String(cell.text); });
    e.view = cell;
    created.push(cell);
  });
  /** @type {(() => void) | null} */
  let onBind = null;
  rv.addEventListener('bindview', (/** @type {any} */ e) => {
    order.push('bind');
    e.view.text = 'item ' + String(e.id);
    binds.push({ id: e.id, position: e.position, view: e.view, viewType: e.viewType, isClass: e instanceof g.RecyclerViewBindEvent });
    if (onBind !== null) onBind.call(e);
  });
  /** @type {any[]} */
  const scrolls = [];
  rv.addEventListener('scroll', (/** @type {any} */ e) => { scrolls.push(e); });
  /** @type {string[]} */
  const states = [];
  rv.addEventListener('scrollstatechange', () => { states.push(rv.scrollState); });

  activity.contentView = rv;
  assert('挂上之后排完一屏', await until(() => binds.length > 0 && rv.viewAt(0) !== null, 3000), true);
  await sleep(200);
  if (firstCreate !== null) {
    assert('createview 是 RecyclerViewCreateEvent', firstCreate.isClass, true);
    assert('createview 的 viewType', firstCreate.viewType, 'default');
    assert('createview 的 view 一开始是 null', firstCreate.view, null);
    assert('createview 不可取消', firstCreate.cancelable, false);
  }
  assert('bindview 是 RecyclerViewBindEvent', binds[0] !== undefined && binds[0].isClass, true);
  assert('第一次 bindview 是第 0 项', binds[0] !== undefined ? binds[0].id + '@' + binds[0].position : '', 'i0@0');
  assert('第一次 bindview 填的是第一个建的格子', binds[0] !== undefined && binds[0].view === created[0], true);
  assert('第一次 bindview 的 viewType', binds[0] !== undefined ? binds[0].viewType : '', 'default');
  assert('当场派发：建一个、填一个', order.slice(0, 4).join(','), 'create,bind,create,bind');
  const cell0 = created[0];
  assert('格子的 parent 是列表', cell0 !== undefined && cell0.parent === rv, true);
  assert('格子挂在列表的页面上', cell0 !== undefined && cell0.activity === activity, true);
  assert('bindview 里写的字', cell0 !== undefined ? cell0.text : '', 'item i0');
  assert('viewAt(0) 是填着第 0 项的格子', rv.viewAt(0) === cell0, true);
  assert('positionOf(格子)', rv.positionOf(cell0), 0);
  assert('positionOf(不是格子的视图) 是 null', rv.positionOf(new TextView()), null);
  assert('还没排到的项 viewAt 是 null', rv.viewAt(99), null);
  const listFrame = rv.frame;
  const visible = listFrame === null ? 0 : Math.ceil((listFrame.height - TOP) / ROW);
  assert('第一屏建的格子数是一屏放得下的（差不到 1）', Math.abs(created.length - visible) <= 1, true);
  assert('第一屏每个格子填了一次', binds.length, created.length);
  const f0 = cell0 === undefined ? null : cell0.frame;
  assert('格子的位置：在内边距下面', f0 !== null && near(f0.y, TOP, 0.01) && f0.x === 0, true);
  assert('格子的大小：宽撑满、高是 view.layout 写的', f0 !== null && listFrame !== null &&
         near(f0.width, listFrame.width, 0.01) && near(f0.height, ROW, 0.01), true);
  const f1 = rv.viewAt(1) === null ? null : rv.viewAt(1).frame;
  assert('第二个格子接在下面', f1 !== null && near(f1.y, TOP + ROW, 0.01), true);
  assert('firstVisibleItemPosition', vlm.firstVisibleItemPosition, 0);
  assert('firstCompletelyVisibleItemPosition', vlm.firstCompletelyVisibleItemPosition, 0);
  assert('lastVisibleItemPosition 是最后一个排出来的', vlm.lastVisibleItemPosition, binds.length - 1);
  assert('scrollState 是 idle', rv.scrollState, 'idle');
  assert('verticalScrollOffset 是 0', rv.verticalScrollOffset, 0);
  assert('verticalScrollRange 是 100 项的高（dp）', near(rv.verticalScrollRange, 100 * ROW, 1), true);
  assert('verticalScrollExtent 小于 range', rv.verticalScrollExtent > 0 && rv.verticalScrollExtent < rv.verticalScrollRange, true);
  assert('竖着的列表 horizontalScrollRange 是 0', rv.horizontalScrollRange, 0);

  // Tap a cell
  console.log('[acceptance] tap item i3');
  assert('格子点得到', await until(() => clicked === 'item i3', 15000), true);

  // ===== Scrolling from code =====
  console.log('  --- 列表：滚动 ---');
  scrolls.length = 0;
  rv.scrollBy(0, 5 * ROW);
  assert('scrollBy 当场滚：第 5 项到了最上面', vlm.firstVisibleItemPosition, 5);
  assert('scrollBy 之后 verticalScrollOffset 是滚过的距离', near(rv.verticalScrollOffset, 5 * ROW, 1), true);
  assert('scroll 事件延后一轮', scrolls.length, 0);
  // scroll is also sent when the system has laid out and the visible range changed (dx and dy both
  // 0); pick the one that scrolled
  assert('收到 scroll', await until(() => scrolls.some((e) => e.dy !== 0), 1000), true);
  const s0 = scrolls.find((e) => e.dy !== 0);
  assert('scroll 是 RecyclerViewScrollEvent', s0 instanceof g.RecyclerViewScrollEvent, true);
  assert('scroll 带这一次滚了多少（dp）', s0 === undefined ? '' : s0.dx + ',' + s0.dy, '0,' + 5 * ROW);
  assert('scrollBy 超出范围也不抛（滚到头为止）', thrown(() => rv.scrollBy(0, -100000)), '没抛');
  assert('滚回了最上面', vlm.firstVisibleItemPosition, 0);

  // No offset: as in Java, scrolls the least distance needed to reveal it fully. One further down
  // stops at the end, one further up stops at the start, a visible one does not move
  rv.scrollToPosition(50);
  assert('scrollToPosition(50)：第 50 项在后面，排完版停在末尾',
         await until(() => vlm.lastCompletelyVisibleItemPosition === 50 && vlm.lastVisibleItemPosition === 50, 2000), true);
  const firstAt50 = vlm.firstVisibleItemPosition;
  rv.scrollToPosition(48);
  await sleep(300);
  assert('scrollToPosition 一项已经整个看得见：不动', vlm.firstVisibleItemPosition, firstAt50);
  rv.scrollToPosition(10);
  assert('scrollToPosition(10)：第 10 项在前面，停在开头',
         await until(() => vlm.firstVisibleItemPosition === 10 && vlm.firstCompletelyVisibleItemPosition === 10, 2000), true);
  rv.scrollToPosition(60, { offset: 2 * ROW });
  assert('scrollToPosition 带 offset：第 60 项离顶 2 格，第 58 项在最上面',
         await until(() => vlm.firstVisibleItemPosition === 58 && vlm.firstCompletelyVisibleItemPosition === 58, 2000), true);
  const at60 = rv.viewAt(60);
  assert('offset 是 dp：第 60 项的 y', at60 !== null && near(at60.frame.y, TOP + 2 * ROW, 0.01), true);
  assert('positionOf(viewAt(60))', rv.positionOf(at60), 60);
  assert('scrollToPosition 超出范围抛 RangeError', thrown(() => rv.scrollToPosition(100)), 'RangeError');

  states.length = 0;
  rv.smoothScrollToPosition(10);
  assert('smoothScrollToPosition 滚到第 10 项、停下',
         await until(() => vlm.firstCompletelyVisibleItemPosition === 10 && rv.scrollState === 'idle', 5000), true);
  // scrollState is read live from the native side, while scrollstatechange is dispatched on the
  // next turn: at the moment we waited for above the native side has stopped, but the idle event
  // may not have arrived yet and only settling was recorded (happened occasionally on Release).
  // Wait for it
  await until(() => states[states.length - 1] === 'idle', 1000);
  assert('scrollstatechange：先 settling 再 idle', states.join(','), 'settling,idle');
  rv.smoothScrollBy(0, 2 * ROW, { duration: 200 });
  assert('smoothScrollBy 带 duration：滚过 2 格停下',
         await until(() => vlm.firstVisibleItemPosition === 12 && rv.scrollState === 'idle', 2000), true);
  rv.smoothScrollBy(0, 40 * ROW, { duration: 3000 });
  await sleep(300);
  assert('smoothScrollBy 进行中 scrollState 是 settling', rv.scrollState, 'settling');
  rv.stopScroll();
  assert('stopScroll 当场停：scrollState 是 idle', rv.scrollState, 'idle');
  const stoppedAt = vlm.firstVisibleItemPosition;
  await sleep(400);
  assert('stopScroll 之后不再滚', vlm.firstVisibleItemPosition, stoppedAt);

  // Swipe with a finger
  rv.scrollToPosition(20, { offset: 0 });
  await until(() => vlm.firstVisibleItemPosition === 20, 2000);
  await sleep(200);
  states.length = 0;
  console.log('[acceptance] swipe 0 -800 item i23');
  assert('手指往上划，列表往下滚', await until(() => (vlm.firstVisibleItemPosition ?? 0) > 20, 15000), true);
  assert('手指划的时候 scrollState 有 dragging', await until(() => states.includes('dragging'), 2000), true);
  assert('手指划完停下来', await until(() => rv.scrollState === 'idle', 5000), true);
  // On a long jump (scrollToPosition) the system recycles all cells on screen, and the recycled
  // pool keeps only 5 of each kind and drops the rest: the list lets go of them too
  const held = created.filter((c) => c.parent === rv);
  const dropped = created.filter((c) => c.parent !== rv);
  console.log('  （列表：建过 ' + created.length + ' 个格子，列表还拿着 ' + held.length + ' 个，填过 ' + binds.length + ' 次）');
  assert('滚了好几屏，列表拿着的格子数有限（复用）', held.length <= 30, true);
  assert('填格子的次数比建的多（格子在复用）', binds.length > created.length + 20, true);
  assert('系统丢掉的格子列表放手了，变回自由的',
         dropped.length > 0 && dropped.every((c) => c.parent === null && c.activity === null), true);

  // ===== Snapshot: add, remove, move =====
  console.log('  --- 列表：快照 ---');
  rv.scrollToPosition(0);
  await until(() => vlm.firstVisibleItemPosition === 0, 2000);
  await sleep(300);
  const c0 = rv.viewAt(0);
  const c2 = rv.viewAt(2);
  let bindsBefore = binds.length;
  const next = ['new', 'i0', ...ids.slice(2)];
  rv.items = next;
  assert('写了马上读到的是新的', rv.items[0], 'new');
  assert('增删移动之后排好', await until(() => rv.viewAt(0) !== null && rv.viewAt(0).text === 'item new' &&
                                              rv.positionOf(c0) === 1, 3000), true);
  await sleep(800);
  assert('原来的格子挪到了新位置', rv.viewAt(1) === c0 && rv.positionOf(c2) === 2, true);
  // When an item is removed the system lays out one extra item at the bottom for the animation
  // (pre-layout), which may get filled; visible old cells are not refilled
  const rebound = binds.slice(bindsBefore).map((b) => b.id);
  assert('新加的那一项填了，挪了位置的旧格子没有重新填',
         rebound.includes('new') && !rebound.includes('i0') && !rebound.includes('i2'), true);

  // Writing items in bindview: the system uses it after finishing this pass
  let readInBind = false;
  onBind = /** @this {any} */ function () {
    const ev = /** @type {any} */ (this);
    if (ev.id !== 'trigger') return;
    onBind = null;
    rv.items = ['trigger', 'late', ...rv.items.filter((/** @type {unknown} */ x) => x !== 'trigger')];
    readInBind = rv.items[1] === 'late';
  };
  rv.items = ['trigger', ...rv.items];
  assert('在 bindview 里写 items 不抛，系统排完再用',
         await until(() => rv.viewAt(1) !== null && rv.viewAt(1).text === 'item late', 3000), true);
  assert('在 bindview 里写了马上读到的是新的', readInBind, true);

  // viewType: creates another kind of cell; when the same id changes kind, it is refilled in a
  // different cell
  rv.items = [{ id: 'h', viewType: 'big' }, ...ids];
  assert('另一种 viewType 建另一种格子', await until(() => rv.viewAt(0) !== null && rv.viewAt(0).text === 'item h', 3000), true);
  assert('大格子的高', near(rv.viewAt(0).frame.height, BIG, 0.01), true);
  assert('大格子的 bindview 带它的 viewType', binds.filter((b) => b.id === 'h').pop()?.viewType, 'big');
  rv.items = ['h', ...ids];
  assert('同一个 id 换成 default，用普通格子重新填',
         await until(() => rv.viewAt(0) !== null && near(rv.viewAt(0).frame.height, ROW, 0.01) && rv.viewAt(0).text === 'item h', 3000), true);

  // No view given in createview: logs a warning and this item is empty; a wrong view throws
  const original = console.warn;
  /** @type {string[]} */
  const warned = [];
  console.warn = (/** @type {unknown} */ first) => { warned.push(String(first)); };
  try {
    bindsBefore = binds.length;
    rv.items = [{ id: 'e', viewType: 'empty' }, { id: 's', viewType: 'strict' }, ...ids];
    await until(() => rv.viewAt(2) !== null && rv.viewAt(2).text === 'item i0', 3000);
    await sleep(500);
  } finally {
    console.warn = original;
  }
  assert('createview 没给视图：打警告', warned.some((w) => w.includes('createview') && w.includes('"empty"')), true);
  assert('空的那一项 viewAt 是 null', rv.viewAt(0), null);
  assert('空的那一项不派发 bindview', binds.slice(bindsBefore).some((b) => b.id === 'e'), false);
  assert('空格子后面照常', rv.viewAt(1) !== null && rv.viewAt(1).text === 'item s', true);
  assert("createview 里 view 写 'x' 抛 TypeError、写已经是格子的视图抛 HierarchyRequestError",
         strictErrors.join(','), 'TypeError,HierarchyRequestError');

  // rebindItems: refills in the existing cells
  rv.items = ids;
  await until(() => rv.viewAt(0) !== null && rv.viewAt(0).text === 'item i0' && rv.positionOf(rv.viewAt(0)) === 0, 3000);
  await sleep(500);
  const showing = rv.viewAt(1);
  bindsBefore = binds.length;
  rv.rebindItems(['i1']);
  assert('rebindItems：重新派发 bindview', await until(() => binds.slice(bindsBefore).some((b) => b.id === 'i1'), 2000), true);
  assert('rebindItems：还是原来那个格子', binds.slice(bindsBefore).find((b) => b.id === 'i1')?.view === showing, true);
  assert('rebindItems 不在 items 里的 id 抛 NotFoundError', thrown(() => rv.rebindItems(['nope'])), 'NotFoundError');

  // ===== Layout managers =====
  console.log('  --- 列表：换排列方式 ---');
  const grid = new g.GridLayoutManager({ spanCount: 3 });
  rv.layoutManager = grid;
  assert('换成三列的网格',
         await until(() => rv.viewAt(3) !== null && rv.viewAt(0).frame.y === rv.viewAt(2).frame.y, 3000), true);
  const width = rv.frame === null ? 0 : rv.frame.width;
  assert('网格：第 4 项在下一行', near(rv.viewAt(3).frame.y, rv.viewAt(0).frame.y + ROW, 0.01), true);
  assert('网格：每格三分之一宽', near(rv.viewAt(1).frame.width, width / 3, 1), true);
  assert('网格的 firstVisibleItemPosition', grid.firstVisibleItemPosition, 0);
  assert('换下来的排列方式可以给别的列表用', thrown(() => { other.layoutManager = vlm; }), '没抛');
  other.layoutManager = null;
  grid.spanCount = 2;
  assert('挂着时改 spanCount：变成两列',
         await until(() => rv.viewAt(2) !== null && rv.viewAt(1).frame.y === rv.viewAt(0).frame.y &&
                           rv.viewAt(2).frame.y > rv.viewAt(0).frame.y, 3000), true);

  // Horizontal: the cells say full width, so only one cell fits on a screen
  const horizontal = new g.LinearLayoutManager({ orientation: 'horizontal' });
  rv.layoutManager = horizontal;
  assert('横着排：第一格撑满宽', await until(() => rv.viewAt(0) !== null &&
         near(rv.viewAt(0).frame.width, width, 0.01) && rv.viewAt(1) === null, 3000), true);
  assert('横着的列表 horizontalScrollRange 大于 0、verticalScrollRange 是 0',
         rv.horizontalScrollRange > 0 && rv.verticalScrollRange === 0, true);
  rv.scrollBy(width, 0);
  assert('横着滚一屏：第二项到了最前面', horizontal.firstVisibleItemPosition === 1 &&
         rv.viewAt(1) !== null && near(rv.viewAt(1).frame.x, 0, 0.01), true);
  rv.scrollBy(-width, 0);
  horizontal.orientation = 'vertical';
  assert('挂着时改 orientation：竖过来',
         await until(() => rv.viewAt(1) !== null && rv.viewAt(1).frame.y > rv.viewAt(0).frame.y, 3000), true);
  horizontal.reverseLayout = true;
  assert('reverseLayout：第 0 项在最下面',
         await until(() => rv.viewAt(1) !== null && rv.viewAt(0).frame.y > rv.viewAt(1).frame.y, 3000), true);
  horizontal.reverseLayout = false;

  // Staggered grid: ordinary and big cells alternate
  const staggered = new g.StaggeredGridLayoutManager({ spanCount: 2 });
  rv.items = ids.map((id, i) => ({ id, viewType: i % 2 === 0 ? 'default' : 'big' }));
  rv.layoutManager = staggered;
  assert('瀑布流：两列', await until(() => rv.viewAt(1) !== null && rv.viewAt(1).frame.x > rv.viewAt(0).frame.x, 3000), true);
  const firsts = staggered.firstVisibleItemPositions;
  assert('firstVisibleItemPositions 每一列一个', Array.isArray(firsts) ? firsts.join(',') : String(firsts), '0,1');
  assert('lastVisibleItemPositions 每一列一个', Array.isArray(staggered.lastVisibleItemPositions) &&
         staggered.lastVisibleItemPositions.length === 2, true);
  assert('挂着时 invalidateSpanAssignments 不抛', thrown(() => staggered.invalidateSpanAssignments()), '没抛');
  assert('瀑布流正在用：给第二个列表抛 InvalidStateError', thrown(() => { other.layoutManager = staggered; }), 'InvalidStateError');

  // ===== Detach and put back =====
  console.log('  --- 列表：拿下来再放回去 ---');
  rv.layoutManager = vlm;
  rv.items = ids;
  rv.scrollToPosition(30, { offset: 0 });
  await until(() => vlm.firstVisibleItemPosition === 30, 2000);
  await sleep(500);
  const createdBefore = created.length;
  const box = new LinearLayout();
  activity.contentView = box;
  assert('拿下来：格子跟着拿下来', created.every((c) => c.activity === null), true);
  assert('拿下来：scrollState 是 null', rv.scrollState, null);
  assert('拿下来：firstVisibleItemPosition 是 null', vlm.firstVisibleItemPosition, null);
  bindsBefore = binds.length;
  rv.rebindItems(['i31']);
  activity.contentView = rv;
  assert('放回去：还在第 30 项', await until(() => vlm.firstVisibleItemPosition === 30, 3000), true);
  await sleep(300);
  assert('放回去：没有再建格子', created.length, createdBefore);
  assert('拿下来时 rebindItems 的那一项放回去重新填了', binds.slice(bindsBefore).some((b) => b.id === 'i31'), true);
  console.log('[acceptance] tap item i32');
  assert('放回去的格子点得到', await until(() => clicked === 'item i32', 15000), true);

  // ===== Density change: cell heights stay in dp =====
  console.log('  --- 列表：密度 ---');
  const changed = new Promise((resolve) => {
    activity.addEventListener('windowinsetschange', () => resolve(true), { once: true });
    setTimeout(() => resolve(false), 10000);
  });
  console.log('[acceptance] density 560');
  assert('密度改成 560 dpi（等到边衬变了）', await changed, true);
  await sleep(800);
  const atDensity = rv.viewAt(vlm.firstVisibleItemPosition ?? 0);
  assert('密度变了之后格子还是 64 dp 高', atDensity !== null && near(atDensity.frame.height, ROW, 0.5), true);
  const restored = new Promise((resolve) => {
    activity.addEventListener('windowinsetschange', () => resolve(true), { once: true });
    setTimeout(() => resolve(false), 10000);
  });
  console.log('[acceptance] density restore');
  assert('密度还原', await restored, true);
  await sleep(800);

  activity.contentView = null;
}
