// PoC acceptance step for C++ V8 bindgen Android View classes (Activity, View, ViewGroup,
// LinearLayout, TextView). All lengths are native px; constructors require an Activity.

/**
 * @param {() => unknown} fn
 * @returns {unknown}
 */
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
export async function stepView(ctx) {
  const { assert, activity } = ctx;
  assert('view: 收到 Activity 实例', activity instanceof Activity, true);
  if (!activity) return;

  // 1. Construction rules & invalid arguments
  const noArgErr = thrown(() => new /** @type {any} */ (View)());
  assert('view: new View() 无参抛 TypeError', noArgErr instanceof TypeError, true);

  const badArgErr = thrown(() => new /** @type {any} */ (View)(123));
  assert('view: new View(123) 错参抛 TypeError', badArgErr instanceof TypeError, true);

  const abstractErr = thrown(() => new /** @type {any} */ (ViewGroup)(activity));
  assert('view: new ViewGroup(activity) 抽象类抛 TypeError', abstractErr instanceof TypeError, true);

  const actErr = thrown(() => new /** @type {any} */ (Activity)());
  assert('view: new Activity() 不可构造抛 TypeError', actErr instanceof TypeError, true);

  assert('view: activity.density 是有限正数', typeof activity.density === 'number' && Number.isFinite(activity.density) && activity.density > 0, true);

  // 2. Native construction & inheritance chain
  const root = new LinearLayout(activity);
  const plain = new View(activity);
  const tv = new TextView(activity);

  assert('view: View instanceof EventTarget', plain instanceof EventTarget, true);
  assert('view: LinearLayout instanceof ViewGroup', root instanceof ViewGroup, true);
  assert('view: LinearLayout instanceof View', root instanceof View, true);
  assert('view: TextView instanceof View', tv instanceof View, true);

  // 3. Enums (IntDef), native px properties, UTF-16 text
  root.orientation = 'vertical';
  assert('view: LinearLayout.orientation 读写 vertical', root.orientation, 'vertical');
  root.gravity = Gravity.CENTER;
  assert('view: LinearLayout.gravity 读写 Gravity.CENTER', root.gravity, Gravity.CENTER);
  root.orientation = 'horizontal';
  assert('view: LinearLayout.orientation 读写 horizontal', root.orientation, 'horizontal');
  // Invalid enum property write warns and leaves value unchanged
  root.orientation = /** @type {any} */ ('diagonal');
  assert('view: 非法枚举写忽略且原值不变', root.orientation, 'horizontal');

  plain.setBackgroundColor(0xff224466 | 0);
  const specW = ViewMeasureSpec.makeMeasureSpec(320, 'exactly');
  const specH = ViewMeasureSpec.makeMeasureSpec(160, 'atMost');
  assert('view: ViewMeasureSpec 解析 mode/size', ViewMeasureSpec.getMode(specW) === 'exactly' && ViewMeasureSpec.getSize(specW) === 320 && typeof ViewMeasureSpec.EXACTLY === 'number', true);
  plain.minimumHeight = 80;
  plain.measure(specW, specH);
  assert('view: View.measure() 后 measuredWidth/measuredHeight 有效', plain.measuredWidth === 320 && plain.measuredHeight >= 80, true);

  tv.text = 'Hello 🚀 Nacre 中文';
  assert('view: TextView.text UTF-16 读写一致', tv.text, 'Hello 🚀 Nacre 中文');
  tv.hint = 'Type here';
  assert('view: TextView.hint 读写一致', tv.hint, 'Type here');
  tv.maxLines = 2;
  assert('view: TextView.maxLines 读写一致', tv.maxLines, 2);
  tv.setTextColor(0xff112233 | 0);
  tv.setTextSize(0, 42); // TypedValue.COMPLEX_UNIT_PX = 0

  plain.alpha = 0.5;
  assert('view: View.alpha 读写', Math.abs(plain.alpha - 0.5) < 0.01, true);
  plain.visibility = 'invisible';
  assert('view: View.visibility 枚举读写', plain.visibility, 'invisible');
  plain.visibility = 'visible';

  // Native px padding (no implicit density scaling)
  plain.setPadding(10, 20, 30, 40);
  assert('view: paddingLeft 原生 px 为 10', plain.paddingLeft, 10);
  assert('view: paddingTop 原生 px 为 20', plain.paddingTop, 20);
  assert('view: paddingRight 原生 px 为 30', plain.paddingRight, 30);
  assert('view: paddingBottom 原生 px 为 40', plain.paddingBottom, 40);

  // 4. Container tree & overloads
  root.clipChildren = false;
  assert('view: ViewGroup.clipChildren 读写', root.clipChildren, false);
  root.addView(plain);
  root.addView(tv, 0);
  assert('view: ViewGroup.childCount 为 2', root.childCount, 2);
  assert('view: getChildAt(0) === tv', root.getChildAt(0), tv);
  assert('view: getChildAt(1) === plain', root.getChildAt(1), plain);
  assert('view: View.parent 返回父容器 root', plain.parent, root);
  assert('view: 未挂载根视图 parent 为 null', root.parent, null);

  root.removeView(plain);
  assert('view: removeView 后 childCount 为 1', root.childCount, 1);
  assert('view: removeView 后 plain.parent 为 null', plain.parent, null);
  assert('view: getChildAt(0) 仍为 tv', root.getChildAt(0), tv);

  // 5. Attach to Activity & test synchronous layout + asynchronous click events
  let layoutCount = 0;
  let syncOrder = '';
  const layoutPromise = new Promise((resolve) => {
    const timer = setTimeout(() => resolve(false), 3000);
    tv.addEventListener('layout', () => {
      layoutCount += 1;
      syncOrder += 'L';
      clearTimeout(timer);
      resolve(true);
    }, { once: true });
  });

  activity.setContentView(root);

  const gotLayout = await layoutPromise;
  assert('view: 挂载后触发了同步 layout 事件', gotLayout, true);
  assert('view: 挂载布局后 tv.width > 0 (原生 px)', tv.width > 0 && tv.height > 0, true);
  const winLoc = tv.getLocationInWindow();
  assert('view: View.getLocationInWindow 返回 [x, y] 数值数组', Array.isArray(winLoc) && winLoc.length === 2 && Number.isFinite(winLoc[0]) && Number.isFinite(winLoc[1]), true);

  let clickCount = 0;
  const clickPromise = new Promise((resolve) => {
    const timer = setTimeout(() => resolve(false), 3000);
    tv.addEventListener('click', () => {
      clickCount += 1;
      resolve(true);
      clearTimeout(timer);
    }, { once: true });
  });

  tv.isClickable = true;
  const performed = tv.performClick();
  assert('view: performClick() 返回 true', performed, true);
  // Click event is async (queued to next main-loop turn), so clickCount is still 0 synchronously
  assert('view: click 事件为异步派发，当场同步尚未递增', clickCount, 0);
  const gotClick = await clickPromise;
  assert('view: 下一轮收到异步 click 事件', gotClick && clickCount === 1, true);

  // Cleanup
  root.removeAllViews();
  assert('view: removeAllViews 后 childCount 为 0', root.childCount, 0);
}
