// Animation: interpolators, ValueAnimator / ObjectAnimator, view.animate(),
// requestAnimationFrame / cancelAnimationFrame, and application.animatorDurationScale.

/** @param {() => unknown} fn */
function thrown(fn) {
  try {
    fn();
    return '没抛';
  } catch (err) {
    return err instanceof Error ? err.name : typeof err;
  }
}

/** @param {Promise<unknown>} p */
async function settled(p) {
  try {
    return '兑现 ' + String(await p);
  } catch (err) {
    return '拒绝 ' + (err instanceof Error ? err.name : typeof err);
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

/** @param {unknown} a @param {number} b */
const near = (a, b) => typeof a === 'number' && Math.abs(a - b) < 1e-4;

/** @param {unknown} a @param {number} lo @param {number} hi */
const between = (a, lo, hi) => typeof a === 'number' && a > lo && a < hi;

/** @param {EventTarget} target @param {string} type @param {number} ms */
function once(target, type, ms) {
  return new Promise((resolve) => {
    target.addEventListener(type, () => resolve(true), { once: true });
    setTimeout(() => resolve(false), ms);
  });
}

/** @param {EventTarget} target @param {string[]} types */
function record(target, types) {
  /** @type {string[]} */
  const log = [];
  for (const t of types) target.addEventListener(t, () => { log.push(t); });
  return log;
}

/** @param {Promise<unknown>} p @param {number} ms */
function within(p, ms) {
  return Promise.race([settled(p), sleep(ms).then(() => '没落定')]);
}

/** @returns {Promise<number>} */
const nextFrame = () => new Promise((resolve) => { requestAnimationFrame(resolve); });

/** @param {import("../main.js").StepContext} ctx */
export async function stepAnimation(ctx) {
  const { assert, activity } = ctx;
  if (!activity) return;
  /** @type {any} */
  let bad;
  const g = /** @type {any} */ (globalThis);

  // ===== Interpolators =====
  console.log('  --- 动画：插值器 ---');
  assert('BaseInterpolator 不能 new', thrown(() => new g.BaseInterpolator()), 'TypeError');
  const linear = new LinearInterpolator();
  assert('LinearInterpolator 是 BaseInterpolator', linear instanceof BaseInterpolator, true);
  assert('Linear(0.25)', near(linear.getInterpolation(0.25), 0.25), true);
  assert('Accelerate() 是 t²', near(new AccelerateInterpolator().getInterpolation(0.5), 0.25), true);
  assert('Accelerate({ factor: 2 }) 是 t⁴', near(new AccelerateInterpolator({ factor: 2 }).getInterpolation(0.5), 0.0625), true);
  assert('Accelerate({}) 用默认的 factor 1', near(new AccelerateInterpolator({}).getInterpolation(0.5), 0.25), true);
  assert('Accelerate(null) 当成空的 options', near(new AccelerateInterpolator(/** @type {any} */ (null)).getInterpolation(0.5), 0.25), true);
  assert("Accelerate({ factor: '2' }) 照 Number()", near(new AccelerateInterpolator(/** @type {any} */ ({ factor: '2' })).getInterpolation(0.5), 0.0625), true);
  assert('Accelerate 照 Java 按位置传 factor 抛 TypeError', thrown(() => new AccelerateInterpolator(/** @type {any} */ (2))), 'TypeError');
  let interpParamMsg = '';
  try {
    new AccelerateInterpolator(/** @type {any} */ (2));
  } catch (err) {
    interpParamMsg = err instanceof Error ? err.message : String(err);
  }
  assert('插值器构造函数 options 传错报 parameter 1', interpParamMsg.includes('parameter 1'), true);
  assert("Accelerate({ factor: 'x' }) 抛 TypeError", thrown(() => new AccelerateInterpolator(/** @type {any} */ ({ factor: 'x' }))), 'TypeError');
  assert('Decelerate() 是 1-(1-t)²', near(new DecelerateInterpolator().getInterpolation(0.5), 0.75), true);
  assert('Decelerate({ factor: 2 })', near(new DecelerateInterpolator({ factor: 2 }).getInterpolation(0.5), 0.9375), true);
  assert('Anticipate() 先往回走', near(new AnticipateInterpolator().getInterpolation(0.5), -0.125), true);
  assert('Overshoot() 到 1 是 1', near(new OvershootInterpolator().getInterpolation(1), 1), true);
  assert('Overshoot({ tension: 2 }) 中途超过 1', new OvershootInterpolator({ tension: 2 }).getInterpolation(0.8) > 1, true);
  assert('AnticipateOvershoot() 到 1 是 1', near(new AnticipateOvershootInterpolator().getInterpolation(1), 1), true);
  assert('Bounce(1) 照 Android 的公式是 1.0000545', near(new BounceInterpolator().getInterpolation(1), 1.0000545), true);
  assert('Cycle(1) 在 0.25 是 1', near(new CycleInterpolator(1).getInterpolation(0.25), 1), true);
  assert('Cycle 不给次数抛 TypeError', thrown(() => new g.CycleInterpolator()), 'TypeError');
  const ease = new PathInterpolator({ x1: 0.4, y1: 0, x2: 0.2, y2: 1 });
  assert('PathInterpolator 在 0 和 1 的端点', near(ease.getInterpolation(0), 0) && near(ease.getInterpolation(1), 1), true);
  assert('PathInterpolator x1 超范围抛 RangeError', thrown(() => new PathInterpolator({ x1: 1.5, y1: 0, x2: 0.5, y2: 1 })), 'RangeError');

  // ===== ValueAnimator =====
  console.log('  --- 动画：ValueAnimator ---');
  assert('Animator 不能 new', thrown(() => new g.Animator()), 'TypeError');
  const va = new ValueAnimator({ values: [0, 100], duration: 200 });
  assert('ValueAnimator 是 Animator', va instanceof Animator, true);
  assert('ValueAnimator 是 EventTarget', va instanceof EventTarget, true);
  va.repeatCount = Infinity;
  assert('repeatCount 支持 Infinity', va.repeatCount, Infinity);
  assert('repeatCount 写负数抛 RangeError', thrown(() => { va.repeatCount = -1; }), 'RangeError');
  assert('写错之后 repeatCount 不变', va.repeatCount, Infinity);
  va.repeatCount = 0;
  va.repeatMode = 'reverse';
  assert("repeatMode 写 'reverse'", va.repeatMode, 'reverse');
  bad = 'pingpong';
  assert('repeatMode 写错：一条警告',
         warnings(() => { va.repeatMode = bad; }),
         '[Nacre] repeatMode has no value "pingpong"; expected one of: restart / reverse, ignored');
  assert('repeatMode 写错之后值不变', va.repeatMode, 'reverse');
  va.repeatMode = 'restart';

  va.interpolator = linear;
  assert('interpolator 写读是同一个', va.interpolator === linear, true);
  bad = {};
  assert('interpolator 给普通对象抛 TypeError', thrown(() => { va.interpolator = bad; }), 'TypeError');
  va.interpolator = null;
  assert('interpolator 写 null 读回 null', va.interpolator, null);
  va.interpolator = linear;

  va.values = [10, 20];
  assert('values 写 [10, 20]', va.values.join(','), '10,20');
  assert('values 写空数组抛 RangeError', thrown(() => { va.values = []; }), 'RangeError');
  assert('写错之后 values 不变', va.values.join(','), '10,20');

  const seek = new ValueAnimator({ values: [0, 100], duration: 300, interpolator: linear });
  seek.currentPlayTime = 150;
  assert('currentPlayTime 写 150 之后 animatedFraction 是 0.5', near(seek.animatedFraction, 0.5), true);
  assert('currentPlayTime 写 150 之后 animatedValue 是 50', near(seek.animatedValue, 50), true);
  assert('currentPlayTime 读原生', seek.currentPlayTime, 150);
  seek.currentPlayTime = 300;
  assert('currentPlayTime 写到头 animatedValue 是 100', near(seek.animatedValue, 100), true);
  assert('currentPlayTime 写负数抛 RangeError', thrown(() => { seek.currentPlayTime = -1; }), 'RangeError');

  const vc = new ValueAnimator({ values: ['#000000', 'rgb(255, 255, 255)'], interpolator: linear });
  assert('颜色的 values 原样读回', vc.values.join('|'), '#000000|rgb(255, 255, 255)');
  vc.currentPlayTime = 0;
  assert('颜色动画起点读出 CSS 颜色', vc.animatedValue, '#000000');
  vc.currentPlayTime = 300;
  assert('颜色动画终点读出 CSS 颜色', vc.animatedValue, '#ffffff');
  bad = ['#000000', 'nope'];
  assert('颜色的 values 写错：一条警告', warnings(() => { vc.values = bad; }).startsWith('[Nacre] values: '), true);
  assert('颜色写错之后 values 不变', vc.values.join('|'), '#000000|rgb(255, 255, 255)');

  const run = new ValueAnimator({ values: [0, 1], duration: 150, interpolator: linear });
  const runLog = record(run, ['start', 'end', 'cancel', 'repeat']);
  /** @type {number[]} */
  const values = [];
  const onUpdate = () => { values.push(/** @type {number} */ (run.animatedValue)); };
  run.addEventListener('update', onUpdate);
  const ended = once(run, 'end', 3000);
  run.start();
  assert('start() 之后 isStarted', run.isStarted, true);
  assert('事件不在 start() 里当场派发', runLog.length, 0);
  assert('等到 end', await ended, true);
  assert('事件顺序 start、end', runLog.join(','), 'start,end');
  assert('一路收到好几次 update', values.length > 2, true);
  assert('最后一次 update 是终点', near(values[values.length - 1], 1), true);
  assert('结束之后 isRunning 是 false', run.isRunning, false);
  run.removeEventListener('update', onUpdate);

  runLog.length = 0;
  run.duration = 2000;
  run.start();
  await sleep(100);
  assert('跑着的时候 isRunning', run.isRunning, true);
  const cancelEnded = once(run, 'end', 3000);
  run.cancel();
  assert('取消之后收到 end', await cancelEnded, true);
  assert('取消：先 cancel 再 end', runLog.join(','), 'start,cancel,end');
  assert('取消之后停在中途', between(run.animatedValue, 0, 1), true);

  runLog.length = 0;
  run.start();
  run.end();
  await sleep(50);
  assert('end() 跳到终点', near(run.animatedValue, 1), true);
  assert('end()：start、end', runLog.join(','), 'start,end');

  run.duration = 100;
  const reversed = once(run, 'end', 3000);
  run.reverse();
  assert('reverse 之后等到 end', await reversed, true);
  assert('reverse 播完停在起点', near(run.animatedValue, 0), true);

  runLog.length = 0;
  run.repeatCount = 1;
  const repeated = once(run, 'end', 3000);
  run.start();
  await repeated;
  assert('重复一次：start、repeat、end', runLog.join(','), 'start,repeat,end');
  run.repeatCount = 0;

  const pauseLog = record(run, ['pause', 'resume']);
  run.duration = 2000;
  run.start();
  await sleep(50);
  run.pause();
  assert('pause() 之后 isPaused', run.isPaused, true);
  run.resume();
  assert('resume() 之后不再 isPaused', run.isPaused, false);
  run.cancel();
  await sleep(50);
  assert('pause、resume 两个事件', pauseLog.join(','), 'pause,resume');

  // ===== ObjectAnimator =====
  console.log('  --- 动画：ObjectAnimator ---');
  const box = new TextView(activity);
  box.text = '动起来';
  box.setPadding(24, 24, 24, 24);
  const screen = new LinearLayout(activity);
  screen.orientation = 'vertical';
  screen.setPadding(24, 160, 24, 24);
  screen.addView(box);

  const oa = new ObjectAnimator({ target: box, propertyName: 'translationX', values: [0, 80], interpolator: linear, duration: 150 });
  assert('ObjectAnimator 是 ValueAnimator', oa instanceof ValueAnimator, true);
  assert('target 是给的视图', oa.target === box, true);
  assert('propertyName', oa.propertyName, 'translationX');
  assert('目标自由时 start() 抛 InvalidStateError', thrown(() => oa.start()), 'InvalidStateError');

  activity.setContentView(screen);
  await sleep(300);

  const oaEnded = once(oa, 'end', 3000);
  oa.start();
  assert('ObjectAnimator 跑完收到 end', await oaEnded, true);
  assert('跑完 translationX 是 80（px）', near(box.translationX, 80), true);

  oa.values = [0, 200];
  oa.duration = 1000;
  oa.start();
  await sleep(400);
  assert('跑到一半读 translationX 是中间值', between(box.translationX, 10, 190), true);
  const oaCancelled = once(oa, 'end', 3000);
  oa.cancel();
  await oaCancelled;
  const stopped = box.translationX;
  assert('取消之后停在中途', between(stopped, 10, 190), true);
  box.translationX = 0;

  const sy = new ObjectAnimator({ target: box, propertyName: 'scrollY', values: [0, 16], duration: 100 });
  const syEnded = once(sy, 'end', 3000);
  sy.start();
  await syEnded;
  assert('scrollY 跑完是 16（px）', box.scrollY, 16);
  box.scrollY = 0;

  const leaving = new ObjectAnimator({ target: box, propertyName: 'translationX', values: [0, 200], duration: 2000, interpolator: linear });
  const leaveLog = record(leaving, ['cancel', 'end']);
  leaving.start();
  await sleep(300);
  screen.removeView(box);
  await sleep(100);
  assert('目标离开页面：动画被取消（cancel、end）', leaveLog.join(','), 'cancel,end');
  screen.addView(box);
  await sleep(100);
  box.translationX = 0;

  // ===== view.animate() =====
  console.log('  --- 动画：view.animate() ---');
  assert('没有 ViewPropertyAnimator 这个类了', 'ViewPropertyAnimator' in globalThis, false);
  const free = new View(activity);
  assert('自由的视图：animate() reject InvalidStateError', await settled(free.animate({ alpha: 0 })), '拒绝 InvalidStateError');
  assert('to 不是对象：reject TypeError', await settled(box.animate(/** @type {any} */ (5))), '拒绝 TypeError');
  assert('alpha 超出 0–1：reject RangeError', await settled(box.animate({ alpha: 2 })), '拒绝 RangeError');
  assert('signal 不是 AbortSignal：reject TypeError', await settled(box.animate({ alpha: 0.5 }, /** @type {any} */ ({ signal: {} }))), '拒绝 TypeError');

  const t0 = Date.now();
  const done = await settled(box.animate({ alpha: 0.5, translationX: 60, rotation: 45, scaleX: 1.5 }, { duration: 150, interpolator: linear }));
  assert('跑完兑现 true', done, '兑现 true');
  assert('跑了差不多 duration 那么久', Date.now() - t0 >= 120, true);
  assert('跑完 alpha 约 0.5', near(box.alpha, 0.5), true);
  assert('跑完 translationX 约 60（px）', near(box.translationX, 60), true);
  assert('跑完 rotation 约 45', near(box.rotation, 45), true);
  assert('跑完 scaleX 约 1.5', near(box.scaleX, 1.5), true);

  box.translationX = 0; box.rotation = 0; box.scaleX = 1; box.alpha = 1;
  const cycled = await box.animate({ translationX: 40 }, { duration: 120, interpolator: new CycleInterpolator(1) });
  assert('CycleInterpolator(1) 跑完兑现 true', cycled, true);
  assert('CycleInterpolator(1) 终点回到 0', Math.abs(box.translationX) < 1, true);
  box.translationX = 0;

  box.translationX = 0;
  const first = box.animate({ translationX: 200 }, { duration: 1000 });
  await sleep(100);
  const second = box.animate({ translationX: 0 }, { duration: 100 });
  assert('被接走的旧动画兑现 false', await first, false);
  assert('接手的新动画兑现 true', await second, true);
  assert('最后是新动画的终点', near(box.translationX, 0), true);

  const controller = new AbortController();
  const aborted = box.animate({ rotation: 90 }, { duration: 1000, interpolator: linear, signal: controller.signal });
  await sleep(200);
  controller.abort();
  assert('signal 中止：兑现 false', await aborted, false);
  assert('signal 中止：停在中途', between(box.rotation, 1, 89), true);
  box.rotation = 0;

  // ===== requestAnimationFrame =====
  console.log('  --- 动画：requestAnimationFrame ---');
  assert('requestAnimationFrame 在全局', typeof requestAnimationFrame, 'function');
  assert('cancelAnimationFrame 在全局', typeof cancelAnimationFrame, 'function');
  assert('requestAnimationFrame 不给参数抛 TypeError', thrown(() => g.requestAnimationFrame()), 'TypeError');
  assert('cancelAnimationFrame 不认识的编号不抛', thrown(() => cancelAnimationFrame(987654)), '没抛');

  /** @type {number[]} */
  const stamps = [];
  let nowInCallback = 0;
  const id1 = requestAnimationFrame((t) => { stamps.push(t); nowInCallback = performance.now(); });
  const id2 = requestAnimationFrame((t) => { stamps.push(t); });
  const id3 = requestAnimationFrame(() => { stamps.push(-1); });
  assert('返回正整数', Number.isInteger(id1) && id1 > 0, true);
  assert('编号递增', id2 > id1 && id3 > id2, true);
  cancelAnimationFrame(id3);
  await sleep(200);
  assert('取消的那个没调，另外两个调了', stamps.length, 2);
  assert('同一帧的回调拿到同一个时刻', stamps[0] === stamps[1], true);
  const stamp0 = stamps[0] ?? 0;
  assert('时刻和 performance.now() 同一个起点', stamp0 <= nowInCallback && nowInCallback - stamp0 < 100, true);

  /** @type {number[]} */
  const frames = [];
  for (let i = 0; i < 15; i++) frames.push(await nextFrame());
  const avg = ((frames[14] ?? 0) - (frames[0] ?? 0)) / 14;
  assert('连续 15 帧的平均间隔在 5 到 40 毫秒之间', avg > 5 && avg < 40, true);
  assert('每一帧的时刻都比上一帧晚', frames.every((t, i) => i === 0 || t > (frames[i - 1] ?? 0)), true);

  // ===== Animation duration scale =====
  console.log('  --- 动画：动画时长缩放 ---');
  assert('application.animatorDurationScale 是 1', application.animatorDurationScale, 1);
  assert('animatorDurationScale 是只读的', thrown(() => { /** @type {any} */ (application).animatorDurationScale = 2; }), 'TypeError');
  const toZero = once(application, 'animatordurationscalechange', 10000);
  console.log('[acceptance] animscale 0');
  assert('改成 0：收到 animatordurationscalechange', await toZero, true);
  assert('读到 0', application.animatorDurationScale, 0);
  const instant = Date.now();
  assert('缩放是 0：animate() 马上兑现 true', await within(box.animate({ alpha: 0.5 }, { duration: 1000 }), 500), '兑现 true');
  assert('缩放是 0：差不多没花时间', Date.now() - instant < 500, true);
  box.alpha = 1;
  const back = once(application, 'animatordurationscalechange', 10000);
  console.log('[acceptance] animscale restore');
  assert('还原：收到 animatordurationscalechange', await back, true);
  assert('还原之后是 1', application.animatorDurationScale, 1);

  activity.setContentView(new View(activity));
}
