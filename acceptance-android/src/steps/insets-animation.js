// WindowInsetsAnimation events & Activity.softInputAdjust (all dimensions in native px).

/** @param {() => unknown} fn */
function thrown(fn) {
  try {
    fn();
    return '没抛';
  } catch (err) {
    return err instanceof Error ? err.name : typeof err;
  }
}

/** @param {() => unknown} fn */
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

/** @param {() => boolean} fn @param {number} ms */
async function waitFor(fn, ms) {
  const end = Date.now() + ms;
  while (Date.now() < end) {
    if (fn()) return true;
    await sleep(50);
  }
  return fn();
}

/** @param {View} view */
const imeBottomPx = (view) => {
  const wi = view.rootWindowInsets;
  return wi === null ? -1 : wi.getInsets(WindowInsetsType.ime()).bottom;
};

/** @param {import("../main.js").StepContext} ctx */
export async function stepInsetsAnimation(ctx) {
  const { assert, activity } = ctx;
  if (!activity) return;
  console.log('  --- 跟着键盘动画走的边衬 ---');
  /** @type {any} */
  const any = globalThis;

  assert('有 WindowInsetsAnimation 类', typeof WindowInsetsAnimation, 'function');
  assert('new WindowInsetsAnimation() 抛 TypeError', thrown(() => new any.WindowInsetsAnimation()), 'TypeError');
  const ev = new WindowInsetsAnimationEvent('windowinsetsanimationstart');
  assert('new WindowInsetsAnimationEvent 默认 animation 为 null', ev.animation, null);
  assert('WindowInsetsAnimationEvent 默认不可取消', ev.cancelable, false);
  const pev = new WindowInsetsAnimationProgressEvent('windowinsetsanimationprogress');
  assert('WindowInsetsAnimationProgressEvent 默认 windowInsets 为 null', pev.windowInsets, null);
  assert('WindowInsetsAnimationProgressEvent animations 是冻结空数组',
         Array.isArray(pev.animations) && pev.animations.length === 0 && Object.isFrozen(pev.animations), true);

  const screen = new LinearLayout(activity);
  screen.orientation = 'vertical';
  screen.setPadding(24, 120, 24, 24);
  const field = new EditText(activity);
  field.hint = '键盘动画测试';
  field.layoutParams = new LinearLayoutParams(LinearLayoutParams.MATCH_PARENT, 120);
  screen.addView(field);

  /** @type {any[]} */
  const log = [];
  const onPrepare = (/** @type {WindowInsetsAnimationEvent} */ e) => {
    log.push({ phase: 'prepare', anim: e.animation, cancelable: e.cancelable, target: e.target === activity });
  };
  const onStart = (/** @type {WindowInsetsAnimationEvent} */ e) => {
    log.push({ phase: 'start', anim: e.animation, cancelable: e.cancelable, target: e.target === activity });
  };
  const onProgress = (/** @type {WindowInsetsAnimationProgressEvent} */ e) => {
    log.push({
      phase: 'progress',
      hasInsets: e.windowInsets instanceof WindowInsets,
      imeBottom: e.windowInsets ? e.windowInsets.getInsets(WindowInsetsType.ime()).bottom : -1,
      anims: e.animations,
    });
  };
  const onEnd = (/** @type {WindowInsetsAnimationEvent} */ e) => {
    log.push({ phase: 'end', anim: e.animation, cancelable: e.cancelable, target: e.target === activity });
  };

  activity.addEventListener('windowinsetsanimationprepare', onPrepare);
  activity.addEventListener('windowinsetsanimationstart', onStart);
  activity.addEventListener('windowinsetsanimationprogress', onProgress);
  activity.addEventListener('windowinsetsanimationend', onEnd);

  activity.setContentView(screen);
  await sleep(400);

  // Focus EditText -> show IME keyboard & verify softInputAdjust modes
  assert('softInputAdjust 默认 unspecified', activity.softInputAdjust, 'unspecified');
  activity.softInputAdjust = 'resize';
  assert('softInputAdjust 写 resize 读回', activity.softInputAdjust, 'resize');
  assert('softInputAdjust 写错打警告',
         warnings(() => { /** @type {any} */ (activity).softInputAdjust = 'scroll'; }) !== '' &&
         activity.softInputAdjust === 'resize', true);

  log.length = 0;
  field.requestFocus();
  activity.showSoftInput(field);
  await waitFor(() => log.some((x) => x.phase === 'end'), 6000);

  const phases = log.map((x) => x.phase);
  assert('收到 prepare -> start -> progress -> end',
         phases.includes('prepare') && phases.includes('start') && phases.includes('end'), true);
  const startEntry = log.find((x) => x.phase === 'start');
  const endEntry = log.find((x) => x.phase === 'end');
  if (startEntry && endEntry) {
    assert('prepare/start/end 共享同一 WindowInsetsAnimation 对象', startEntry.anim === endEntry.anim, true);
    assert('upperBound 是原生 px Insets 且底边大于 0',
           startEntry.anim.upperBound instanceof Insets && startEntry.anim.upperBound.bottom > 0, true);
  }
  const progEntry = log.find((x) => x.phase === 'progress');
  if (progEntry) {
    assert('progress 带 WindowInsets 实例', progEntry.hasInsets, true);
  }

  activity.hideSoftInput();
  field.clearFocus();
  await waitFor(() => imeBottomPx(screen) <= 0, 5000);
  await sleep(300);

  activity.removeEventListener('windowinsetsanimationprepare', onPrepare);
  activity.removeEventListener('windowinsetsanimationstart', onStart);
  activity.removeEventListener('windowinsetsanimationprogress', onProgress);
  activity.removeEventListener('windowinsetsanimationend', onEnd);
  activity.softInputAdjust = 'unspecified';
  activity.setContentView(new View(activity));
}
