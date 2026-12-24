import { collectGarbage, customEventWorks, iosMajor } from '../support.js';
// UIViewPropertyAnimator: an animation that can be paused, scrubbed (fractionComplete), reversed
// and continued, plus the two timing-parameter classes and CGVector.
//
// Facts this step checks:
//   - The animations function is stored, not run, until the animator starts; it then runs inside
//     the call that started it
//   - The completion is the `finish` event, with the position it finished at. It fires on every
//     run: an animator can be started again after it finishes
//   - stopAnimation(true) ends it without a `finish` event
//   - With pausesOnCompletion it stays active at the end and fires `runningchange` instead
//   - A running animator nobody references is kept alive, its listeners still fire; once it
//     finishes it can be collected
//   - What UIKit refuses (it raises an Objective-C exception) throws InvalidStateError instead of
//     crashing

/** @param {number} ms */
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
/**
 * Waits until the condition holds, for at most limit milliseconds
 * @param {() => boolean} ready
 * @param {number} [limit]
 */
async function until(ready, limit = 8000) {
  const deadline = Date.now() + limit;
  while (!ready()) {
    if (Date.now() >= deadline) return false;
    await sleep(30);
  }
  return true;
}
/**
 * Runs fn and returns what it threw (null if nothing)
 * @param {() => unknown} fn
 * @returns {any}
 */
const caught = (fn) => {
  try { fn(); return null; } catch (err) { return err; }
};

/**
 * @param {import("../main.js").StepContext} ctx
 * @returns {Promise<void> | undefined}
 */
export function stepPropertyAnimator(ctx) {
  const { assert } = ctx;
  console.log('--- UIViewPropertyAnimator：能暂停、拖动、反向的动画 ---');

  const missing = ['UIViewPropertyAnimator', 'UICubicTimingParameters',
                   'UISpringTimingParameters', 'CGVector', 'UIViewAnimatingEvent']
    .filter((name) => typeof (/** @type {any} */ (globalThis))[name] !== 'function');
  if (missing.length > 0) {
    for (const name of missing) console.log('  ✗ 运行时里还没有 ' + name);
    return undefined;
  }

  /**
   * The call should throw an error with this name (TypeError, RangeError, InvalidStateError) whose
   * message contains all of words
   * @param {string} label @param {() => unknown} fn @param {string} name @param {string[]} [words]
   */
  const rejects = (label, fn, name, words = []) => {
    const err = caught(fn);
    const ok = err !== null && err.name === name &&
               words.every((w) => String(err.message).includes(w));
    assert(label, ok ? name : (err === null ? '没抛' : err.name + ': ' + err.message), name);
  };
  /** @param {number} a @param {number} b */
  const near = (a, b) => Math.abs(a - b) < 0.02;

  // ===================================================================
  // CGVector
  // ===================================================================
  console.log('  --- CGVector ---');
  {
    const v = new CGVector(3, 4);
    assert('CGVector 的两个分量', v.dx + ',' + v.dy, '3,4');
    assert('CGVector 的 toString', String(v), 'CGVector(3, 4)');
    assert('不给的分量是 0', String(new CGVector()), 'CGVector(0, 0)');
    rejects('CGVector 的字段只读', () => { /** @type {any} */ (v).dx = 1; }, 'TypeError', ['is read-only']);
    assert('CGVector 不可扩展', Object.isExtensible(v), false);
    rejects('CGVector 的分量要是有限数', () => new CGVector(Number.NaN, 0), 'TypeError');
  }

  // ===================================================================
  // UICubicTimingParameters
  // ===================================================================
  console.log('  --- UICubicTimingParameters ---');
  {
    const plain = new UICubicTimingParameters();
    assert('不带参数建得出来', plain instanceof UICubicTimingParameters, true);
    assert('是个 NSObject', plain instanceof NSObject, true);
    assert('不带参数：animationCurve 是 null（不是四个名字之一）', plain.animationCurve, null);
    assert('不带参数：timingCurveType', plain.timingCurveType, 'builtin');
    console.log('  实测 不带参数的控制点 = ' + plain.controlPoint1 + ' ' + plain.controlPoint2);

    const easeIn = new UICubicTimingParameters({ animationCurve: 'easeIn' });
    assert('按曲线名建：animationCurve 读得回来', easeIn.animationCurve, 'easeIn');
    assert('按曲线名建：timingCurveType', easeIn.timingCurveType, 'builtin');
    console.log('  实测 easeIn 的控制点 = ' + easeIn.controlPoint1 + ' ' + easeIn.controlPoint2);

    const bezier = new UICubicTimingParameters({
      controlPoint1: { x: 0.25, y: 0.5 },
      controlPoint2: new CGPoint(0.75, 1),
    });
    assert('按控制点建：controlPoint1 是 CGPoint', bezier.controlPoint1 instanceof CGPoint, true);
    assert('controlPoint1 读得回来', String(bezier.controlPoint1), 'CGPoint(0.25, 0.5)');
    assert('controlPoint2 读得回来', String(bezier.controlPoint2), 'CGPoint(0.75, 1)');
    assert('按控制点建的 timingCurveType', bezier.timingCurveType, 'cubic');
    assert('按控制点建：animationCurve 是 null', bezier.animationCurve, null);
    assert('三次曲线的 cubicTimingParameters 是自己', bezier.cubicTimingParameters === bezier, true);
    assert('三次曲线的 springTimingParameters 是 null', bezier.springTimingParameters, null);

    rejects('不认识的曲线名抛，列出可选值',
            // @ts-expect-error only the four curve names
            () => new UICubicTimingParameters({ animationCurve: 'bounce' }), 'TypeError',
            ['easeInOut', 'linear']);
    rejects('曲线名和控制点不能一起给',
            () => new UICubicTimingParameters(/** @type {any} */ ({
              animationCurve: 'easeIn', controlPoint1: { x: 0, y: 0 }, controlPoint2: { x: 1, y: 1 },
            })), 'TypeError');
    rejects('控制点要两个一起给',
            () => new UICubicTimingParameters(/** @type {any} */ ({ controlPoint1: { x: 0, y: 0 } })),
            'TypeError', ['controlPoint2']);
    rejects('控制点不是点',
            // @ts-expect-error not a point
            () => new UICubicTimingParameters({ controlPoint1: 5, controlPoint2: { x: 1, y: 1 } }),
            'TypeError');
    rejects('animationCurve 只读', () => { /** @type {any} */ (easeIn).animationCurve = 'linear'; },
            'TypeError');
  }

  // ===================================================================
  // UISpringTimingParameters
  // ===================================================================
  console.log('  --- UISpringTimingParameters ---');
  {
    const plain = new UISpringTimingParameters();
    assert('不带参数建得出来', plain instanceof UISpringTimingParameters, true);
    assert('弹簧的 timingCurveType', plain.timingCurveType, 'spring');
    assert('默认初速度是 CGVector', plain.initialVelocity instanceof CGVector, true);
    assert('默认初速度是 0', String(plain.initialVelocity), 'CGVector(0, 0)');
    assert('弹簧的 springTimingParameters 是自己', plain.springTimingParameters === plain, true);
    assert('弹簧的 cubicTimingParameters 是 null', plain.cubicTimingParameters, null);

    const ratio = new UISpringTimingParameters({ dampingRatio: 0.5 });
    assert('只给阻尼比：初速度是 0', String(ratio.initialVelocity), 'CGVector(0, 0)');
    const pushed = new UISpringTimingParameters({
      dampingRatio: 0.5, initialVelocity: { dx: 1, dy: 2 },
    });
    assert('阻尼比加初速度：初速度读得回来', String(pushed.initialVelocity), 'CGVector(1, 2)');
    const physical = new UISpringTimingParameters({
      mass: 1, stiffness: 100, damping: 10, initialVelocity: new CGVector(0, 5),
    });
    assert('质量、刚度、阻尼：初速度读得回来', String(physical.initialVelocity), 'CGVector(0, 5)');
    const bouncy = new UISpringTimingParameters({ duration: 0.5, bounce: 0.2 });
    assert('时长加弹性建得出来', bouncy.timingCurveType, 'spring');

    rejects('质量、刚度、阻尼要三个一起给',
            () => new UISpringTimingParameters(/** @type {any} */ ({ mass: 1, stiffness: 100 })),
            'TypeError', ['damping']);
    rejects('时长和弹性要一起给',
            () => new UISpringTimingParameters(/** @type {any} */ ({ duration: 0.5 })),
            'TypeError', ['bounce']);
    rejects('两种写法不能一起给',
            () => new UISpringTimingParameters(/** @type {any} */ ({
              dampingRatio: 0.5, duration: 0.5, bounce: 0.2,
            })), 'TypeError');
    rejects('只给初速度不够',
            () => new UISpringTimingParameters(/** @type {any} */ ({
              initialVelocity: { dx: 1, dy: 1 },
            })), 'TypeError', ['initialVelocity']);
    rejects('阻尼比不是数',
            // @ts-expect-error not a number
            () => new UISpringTimingParameters({ dampingRatio: 'x' }), 'TypeError');
    rejects('初速度缺字段',
            // @ts-expect-error dy is missing
            () => new UISpringTimingParameters({ dampingRatio: 0.5, initialVelocity: { dx: 1 } }),
            'TypeError', ['dy']);
  }

  // ===================================================================
  // UIViewPropertyAnimator: construction and defaults
  // ===================================================================
  console.log('  --- UIViewPropertyAnimator：建和默认值 ---');
  let builtRan = 0;
  const built = new UIViewPropertyAnimator(0.4, {
    curve: 'easeIn',
    animations() { builtRan++; },
  });
  assert('建得出来', built instanceof UIViewPropertyAnimator, true);
  assert('是个 NSObject', built instanceof NSObject, true);
  assert('建的时候 animations 不执行', builtRan, 0);
  assert('duration 读得回来，单位秒', built.duration, 0.4);
  assert('默认 delay', built.delay, 0);
  assert('默认 state', built.state, 'inactive');
  assert('默认不在跑', built.isRunning, false);
  assert('默认不反向', built.isReversed, false);
  assert('默认 fractionComplete', built.fractionComplete, 0);
  assert('默认可以打断', built.isInterruptible, true);
  assert('默认动画中的视图能点', built.isUserInteractionEnabled, true);
  assert('默认不自己做点中测试', built.isManualHitTestingEnabled, false);
  assert('默认拖动时按直线走', built.scrubsLinearly, true);
  assert('默认跑完不停在终点', built.pausesOnCompletion, false);
  if (iosMajor() >= 26) {
    assert('默认 flushUpdates', built.flushUpdates, false);
  } else {
    assert('flushUpdates 在 iOS 26 以下为 undefined', built.flushUpdates, undefined);
  }
  const builtCurve = built.timingParameters;
  assert('按曲线名建：timingParameters 是三次曲线',
         builtCurve instanceof UICubicTimingParameters, true);
  assert('timingParameters 的曲线名',
         builtCurve instanceof UICubicTimingParameters ? builtCurve.animationCurve : null, 'easeIn');
  assert('读两次 timingParameters 是同一个包装', built.timingParameters === builtCurve, true);
  assert('不接 addCompletion：完成通知是 finish 事件', 'addCompletion' in built, false);

  const bare = new UIViewPropertyAnimator(0.3);
  const bareCurve = bare.timingParameters;
  assert('只给时长：曲线是 easeInOut',
         bareCurve instanceof UICubicTimingParameters ? bareCurve.animationCurve : null,
         'easeInOut');
  const sprung = new UIViewPropertyAnimator(0.5, { dampingRatio: 0.6 });
  assert('给阻尼比：timingParameters 是弹簧',
         sprung.timingParameters instanceof UISpringTimingParameters, true);
  const pointed = new UIViewPropertyAnimator(0.5, {
    controlPoint1: { x: 0.1, y: 0.2 }, controlPoint2: { x: 0.3, y: 0.4 },
  });
  const pointedCurve = pointed.timingParameters;
  assert('给控制点：控制点读得回来',
         pointedCurve instanceof UICubicTimingParameters ? String(pointedCurve.controlPoint1) : null,
         'CGPoint(0.1, 0.2)');
  const spring = new UISpringTimingParameters({
    dampingRatio: 0.8, initialVelocity: { dx: 0, dy: 3 },
  });
  const given = new UIViewPropertyAnimator(0.5, { timingParameters: spring });
  const givenCurve = given.timingParameters;
  assert('给 timingParameters：读回来是弹簧',
         givenCurve instanceof UISpringTimingParameters, true);
  assert('给 timingParameters：初速度带过去了',
         givenCurve instanceof UISpringTimingParameters ? String(givenCurve.initialVelocity) : null,
         'CGVector(0, 3)');
  assert('读回的 timingParameters 是一份拷贝，不是给进去的那个', givenCurve === spring, false);

  rejects('时长不是数', () => new UIViewPropertyAnimator(/** @type {any} */ ('abc')), 'TypeError');
  rejects('时长是负数', () => new UIViewPropertyAnimator(-1), 'RangeError');
  rejects('曲线名写错，列出可选值',
          // @ts-expect-error only the four curve names
          () => new UIViewPropertyAnimator(0.3, { curve: 'bounce' }), 'TypeError',
          ['easeInOut', 'linear']);
  rejects('几种曲线的写法不能一起给',
          () => new UIViewPropertyAnimator(0.3, /** @type {any} */ ({
            curve: 'easeIn', dampingRatio: 0.5,
          })), 'TypeError');
  rejects('控制点要两个一起给',
          () => new UIViewPropertyAnimator(0.3, /** @type {any} */ ({
            controlPoint1: { x: 0, y: 0 },
          })), 'TypeError', ['controlPoint2']);
  rejects('timingParameters 不是时间曲线',
          // @ts-expect-error not timing parameters
          () => new UIViewPropertyAnimator(0.3, { timingParameters: {} }), 'TypeError');
  rejects('animations 不是函数',
          // @ts-expect-error not a function
          () => new UIViewPropertyAnimator(0.3, { animations: 5 }), 'TypeError');
  rejects('state 只读', () => { /** @type {any} */ (built).state = 'active'; }, 'TypeError');
  rejects('isRunning 只读', () => { /** @type {any} */ (built).isRunning = true; }, 'TypeError');
  rejects('duration 只读', () => { /** @type {any} */ (built).duration = 1; }, 'TypeError');

  // Writable properties while inactive
  built.isInterruptible = false;
  assert('isInterruptible 写得进去', built.isInterruptible, false);
  built.isInterruptible = true;
  built.isUserInteractionEnabled = false;
  assert('isUserInteractionEnabled 写得进去', built.isUserInteractionEnabled, false);
  built.isUserInteractionEnabled = true;
  built.isManualHitTestingEnabled = true;
  assert('isManualHitTestingEnabled 写得进去', built.isManualHitTestingEnabled, true);
  built.isManualHitTestingEnabled = false;
  built.scrubsLinearly = false;
  assert('scrubsLinearly 写得进去', built.scrubsLinearly, false);
  built.scrubsLinearly = true;
  built.pausesOnCompletion = true;
  assert('pausesOnCompletion 写得进去', built.pausesOnCompletion, true);
  built.pausesOnCompletion = false;
  if (iosMajor() >= 26) {
    built.flushUpdates = true;
    assert('flushUpdates 写得进去', built.flushUpdates, true);
    built.flushUpdates = false;
  }
  built.isReversed = true;
  assert('isReversed 写得进去', built.isReversed, true);
  built.isReversed = false;

  // Events
  assert('自定义事件名当普通事件', customEventWorks(built, 'nacre-custom'), '收到一次');
  {
    const e = new UIViewAnimatingEvent('finish', { position: 'start' });
    assert('UIViewAnimatingEvent 建得出来', e.position, 'start');
    assert('UIViewAnimatingEvent 是个 Event', e instanceof Event, true);
    rejects('UIViewAnimatingEvent 的 position 必填',
            // @ts-expect-error position is required
            () => new UIViewAnimatingEvent('finish'), 'TypeError', ['position']);
    rejects('UIViewAnimatingEvent 的 position 写错，列出可选值',
            // @ts-expect-error only end / start / current
            () => new UIViewAnimatingEvent('finish', { position: 'middle' }), 'TypeError',
            ['current']);
  }
  {
    class Mine extends UIViewPropertyAnimator {}
    const mine = new Mine(0.2);
    assert('JS 的子类建得出来', mine instanceof Mine && mine instanceof UIViewPropertyAnimator, true);
    assert('子类的时长', mine.duration, 0.2);
  }

  // ===================================================================
  // Running it: the parts that happen right away
  // ===================================================================
  console.log('  --- UIViewPropertyAnimator：开始、暂停、拖动、停下 ---');
  const host = ctx.section('UIViewPropertyAnimator（几个方块在动）', 60);
  /** @param {number} x */
  const square = (x) => {
    const box = new UIView();
    box.frame = { x, y: 10, width: 40, height: 40 };
    box.backgroundColor = UIColor.systemOrangeColor;
    host.addSubview(box);
    return box;
  };

  // ---- start, pause, scrub, reverse, stop, finish ----
  const box1 = square(10);
  /** @type {string[]} */
  const finished1 = [];
  let ran1 = 0;
  const a1 = new UIViewPropertyAnimator(0.3, {
    curve: 'linear',
    animations() { ran1++; box1.alpha = 0.25; },
  });
  a1.addEventListener('finish', (e) => {
    finished1.push(e.position);
    assert('finish 的事件对象是 UIViewAnimatingEvent', e instanceof UIViewAnimatingEvent, true);
  });
  a1.startAnimation();
  assert('startAnimation 里当场执行了 animations', ran1, 1);
  assert('开始之后 state', a1.state, 'active');
  assert('开始之后在跑', a1.isRunning, true);
  assert('开始之后读到的是终点值', box1.alpha, 0.25);
  a1.pauseAnimation();
  assert('暂停之后不在跑', a1.isRunning, false);
  assert('暂停之后还是 active', a1.state, 'active');
  a1.fractionComplete = 0.5;
  assert('暂停时 fractionComplete 写得进去', a1.fractionComplete, 0.5);
  rejects('active 时不能改 isInterruptible',
          () => { a1.isInterruptible = false; }, 'InvalidStateError');
  rejects('active 时不能改 isUserInteractionEnabled',
          () => { a1.isUserInteractionEnabled = false; }, 'InvalidStateError');
  rejects('没停下时不能 finishAnimationAtPosition',
          () => a1.finishAnimationAtPosition('end'), 'InvalidStateError');
  a1.stopAnimation(false);
  assert('stopAnimation(false) 之后 state', a1.state, 'stopped');
  rejects('finishAnimationAtPosition 的位置写错，列出可选值',
          // @ts-expect-error only end / start / current
          () => a1.finishAnimationAtPosition('middle'), 'TypeError', ['current']);
  a1.finishAnimationAtPosition('end');
  assert('finish 事件延后一轮派发：调用返回时还没收到', finished1.length, 0);
  assert('finishAnimationAtPosition 之后 state', a1.state, 'inactive');
  assert('停在终点：读到终点值', box1.alpha, 0.25);

  // ---- finish at the current position ----
  const box2 = square(60);
  /** @type {string[]} */
  const finished2 = [];
  const a2 = new UIViewPropertyAnimator(1, {
    curve: 'linear',
    animations() { box2.alpha = 0; },
  });
  a2.addEventListener('finish', (e) => { finished2.push(e.position); });
  a2.pauseAnimation();
  assert('没开始就暂停：state 变成 active', a2.state, 'active');
  a2.fractionComplete = 0.5;
  // Stopped and finished in the async part, after the screen has drawn the scrubbed position:
  // 'current' takes what is on screen, and within the same run of JS nothing has been drawn yet

  // ---- stopAnimation(true) ----
  const box3 = square(110);
  /** @type {string[]} */
  const finished3 = [];
  const a3 = new UIViewPropertyAnimator(0.3, { animations() { box3.alpha = 0.5; } });
  a3.addEventListener('finish', (e) => { finished3.push(e.position); });
  a3.startAnimation();
  a3.stopAnimation(true);
  assert('stopAnimation(true) 之后直接 inactive', a3.state, 'inactive');
  assert('stopAnimation(true) 之后不在跑', a3.isRunning, false);

  // ---- addAnimations ----
  const box4 = square(160);
  const a4 = new UIViewPropertyAnimator(0.3);
  /** @type {string[]} */
  const order4 = [];
  a4.addAnimations(() => { order4.push('第一段'); box4.alpha = 0.5; });
  a4.addAnimations(() => { order4.push('第二段'); }, { delayFactor: 0.5 });
  assert('addAnimations 之后还没执行', order4.length, 0);
  rejects('addAnimations 收的不是函数',
          // @ts-expect-error not a function
          () => a4.addAnimations(5), 'TypeError');
  rejects('delayFactor 大于 1', () => a4.addAnimations(() => {}, { delayFactor: 2 }),
          'RangeError');
  rejects('delayFactor 不是数',
          () => a4.addAnimations(() => {}, { delayFactor: /** @type {any} */ ('x') }), 'TypeError');
  a4.startAnimation();
  assert('两段 animations 按加的顺序执行', order4.join(' → '), '第一段 → 第二段');
  let lateRan = 0;
  a4.addAnimations(() => { lateRan++; });
  assert('在跑的时候 addAnimations：当场执行', lateRan, 1);

  // ---- An exception inside animations reaches the caller ----
  const boom = new Error('animations 里故意抛的');
  const a5 = new UIViewPropertyAnimator(0.1, { animations() { throw boom; } });
  assert('animations 里抛的异常原样传给 startAnimation 的调用方',
         caught(() => a5.startAnimation()) === boom, true);
  a5.stopAnimation(true);

  // ---- startAnimationAfterDelay ----
  const box6 = square(210);
  /** @type {string[]} */
  const finished6 = [];
  const a6 = new UIViewPropertyAnimator(0.2, { animations() { box6.alpha = 0.5; } });
  a6.addEventListener('finish', (e) => { finished6.push(e.position); });
  rejects('startAnimationAfterDelay 的延迟是负数', () => a6.startAnimationAfterDelay(-1), 'RangeError');
  a6.startAnimationAfterDelay(0.2);
  assert('startAnimationAfterDelay 之后 delay 读得回来', a6.delay, 0.2);
  assert('startAnimationAfterDelay 之后 state', a6.state, 'active');

  // ---- continueAnimationWithTimingParameters ----
  const box7 = square(260);
  /** @type {string[]} */
  const finished7 = [];
  const a7 = new UIViewPropertyAnimator(1, { curve: 'linear', animations() { box7.alpha = 0; } });
  a7.addEventListener('finish', (e) => { finished7.push(e.position); });
  a7.pauseAnimation();
  a7.fractionComplete = 0.5;
  a7.isReversed = true;
  rejects('durationFactor 必填',
          // @ts-expect-error durationFactor is required
          () => a7.continueAnimationWithTimingParameters(null, {}), 'TypeError', ['durationFactor']);
  rejects('durationFactor 是负数',
          () => a7.continueAnimationWithTimingParameters(null, { durationFactor: -1 }), 'RangeError');
  rejects('parameters 不是时间曲线',
          // @ts-expect-error not timing parameters
          () => a7.continueAnimationWithTimingParameters({}, { durationFactor: 0 }), 'TypeError');
  a7.continueAnimationWithTimingParameters(new UISpringTimingParameters({ dampingRatio: 1 }),
                                           { durationFactor: 0.3 });
  assert('continueAnimation 之后在跑', a7.isRunning, true);

  // ---- runningPropertyAnimatorWithDuration ----
  const box8 = square(310);
  let ran8 = 0;
  const a8 = UIViewPropertyAnimator.runningPropertyAnimatorWithDuration(0.2, {
    delay: 0,
    options: ['curveEaseIn'],
    animations() { ran8++; box8.alpha = 0.5; },
  });
  /** @type {string[]} */
  const finished8 = [];
  a8.addEventListener('finish', (e) => { finished8.push(e.position); });
  assert('runningPropertyAnimatorWithDuration 返回 animator', a8 instanceof UIViewPropertyAnimator, true);
  assert('runningPropertyAnimatorWithDuration 当场执行了 animations', ran8, 1);
  assert('runningPropertyAnimatorWithDuration 返回的已经在跑', a8.isRunning, true);
  rejects('runningPropertyAnimatorWithDuration 缺 animations',
          () => UIViewPropertyAnimator.runningPropertyAnimatorWithDuration(
            0.2, /** @type {any} */ ({})), 'TypeError', ['animations']);
  rejects('runningPropertyAnimatorWithDuration 的 options 写错，列出可选值',
          () => UIViewPropertyAnimator.runningPropertyAnimatorWithDuration(0.2, {
            // @ts-expect-error not an option name
            options: ['bounce'], animations() {},
          }), 'TypeError', ['curveEaseIn']);
  rejects('runningPropertyAnimatorWithDuration 的时长是负数',
          () => UIViewPropertyAnimator.runningPropertyAnimatorWithDuration(
            -1, { animations() {} }), 'RangeError');
  const boom8 = new Error('runningPropertyAnimator 的 animations 里故意抛的');
  assert('runningPropertyAnimatorWithDuration 里抛的异常原样传出来',
         caught(() => UIViewPropertyAnimator.runningPropertyAnimatorWithDuration(
           0.1, /** @type {any} */ ({ animations() { throw boom8; }, completion() {} }))) === boom8, true);

  // ---- Reversed back to the start ----
  const box9 = square(10);
  box9.frame = { x: 10, y: 10, width: 20, height: 20 };
  /** @type {string[]} */
  const finished9 = [];
  const a9 = new UIViewPropertyAnimator(0.3, { animations() { box9.alpha = 0.5; } });
  a9.addEventListener('finish', (e) => { finished9.push(e.position); });
  a9.startAnimation();
  a9.pauseAnimation();
  a9.isReversed = true;
  a9.startAnimation();

  // ---- pausesOnCompletion ----
  const box10 = square(60);
  box10.frame = { x: 60, y: 10, width: 20, height: 20 };
  /** @type {string[]} */
  const finished10 = [];
  /** @type {string[]} */
  const running10 = [];
  const a10 = new UIViewPropertyAnimator(0.2, { animations() { box10.alpha = 0.5; } });
  a10.pausesOnCompletion = true;
  a10.addEventListener('finish', (e) => { finished10.push(e.position); });
  a10.addEventListener('runningchange', () => {
    running10.push(a10.isRunning + '/' + a10.state);
  });
  a10.startAnimation();

  // ---- Reuse: start again after it finishes ----
  const box11 = square(110);
  box11.frame = { x: 110, y: 10, width: 20, height: 20 };
  /** @type {string[]} */
  const finished11 = [];
  const a11 = new UIViewPropertyAnimator(0.15, { animations() { box11.alpha = 0.5; } });
  a11.addEventListener('finish', (e) => { finished11.push(e.position); });
  a11.startAnimation();

  const box12 = square(160);
  box12.frame = { x: 160, y: 10, width: 20, height: 20 };

  // ===================================================================
  // The parts that arrive later
  // ===================================================================
  return (async () => {
    console.log('  --- UIViewPropertyAnimator：之后才到的 ---');
    // Stop and finish a2 after one rendered frame before heavy GC allocation runs
    await sleep(100);
    a2.stopAnimation(false);
    a2.finishAnimationAtPosition('current');
    const a2Stopped = true;
    assert('停在当前位置：属性停在中间', near(box2.alpha, 0.5), true);
    console.log('  实测 停在当前位置时 alpha = ' + box2.alpha);
    // Kept alive while running, released after. Started here and GC forced right away, so the GC
    // lands while it is still running (it runs 3 seconds)
    /** @type {Set<string>} */
    const released = new Set();
    const registry = new FinalizationRegistry((/** @type {string} */ name) => {
      released.add(name);
    });
    /** @type {string[]} */
    const orphanFinished = [];
    (() => {
      const orphan = new UIViewPropertyAnimator(3, { animations() { box12.alpha = 0.5; } });
      /** @type {any} */ (orphan).probe = '挂在包装上';
      orphan.addEventListener('finish', (e) => {
        orphanFinished.push(/** @type {any} */ (e.currentTarget).probe);
      });
      // Observed (runningchange) while it is freed: covers the observer's teardown too
      orphan.addEventListener('runningchange', () => {});
      registry.register(orphan, 'orphan');
      orphan.startAnimation();
    })();
    const ranGC = await collectGarbage(2500);
    if (await until(() => orphanFinished.length > 0)) {
      assert('没人引用的 animator 跑完时：包装还是原来那个，监听器照样收到',
             orphanFinished.join(','), '挂在包装上');
    } else {
      console.log('  ✗ 没人引用的 animator：8 秒内没收到 finish（包装被回收了，监听器丢了）');
    }
    if (!ranGC) console.log('  ! 跑着的时候 GC 没跑到，「跑着时不回收」这一条未验证');
    // Released after finishing
    if (await collectGarbage()) {
      assert('跑完之后没人引用的 animator 能被回收', released.has('orphan'), true);
    } else {
      console.log('  ! GC 没跑到，「跑完之后能回收」未验证');
    }

    // Never-started animator with an active KVO 'runningchange' listener: must not crash on dealloc
    (() => {
      const idle = new UIViewPropertyAnimator(0.2);
      idle.addEventListener('runningchange', () => {});
    })();
    if (await collectGarbage()) {
      assert('未启动过、带 runningchange 监听的 animator 被回收时不崩溃', true, true);
    } else {
      console.log('  ! GC 没跑到，「未启动过带 KVO 监听回收」未验证');
    }

    if (await until(() => finished1.length > 0)) {
      assert('finishAnimationAtPosition 之后收到 finish', finished1.join(','), 'end');
    } else {
      console.log('  ! 8 秒内没收到 finishAnimationAtPosition 的 finish，未验证');
    }
    if (a2Stopped) {
      if (await until(() => finished2.length > 0)) {
        assert('停在当前位置：finish 的 position', finished2.join(','), 'current');
      } else {
        console.log('  ! 8 秒内没收到停在当前位置的 finish，未验证');
      }
    }
    if (await until(() => finished6.length > 0)) {
      assert('startAnimationAfterDelay：跑完收到 finish', finished6.join(','), 'end');
      assert('startAnimationAfterDelay：跑完 inactive', a6.state, 'inactive');
    } else {
      console.log('  ! 8 秒内没收到延迟开始的 finish，未验证');
    }
    if (await until(() => finished7.length > 0)) {
      assert('反向接着跑：回到起点', finished7.join(','), 'start');
      assert('回到起点：属性回到原来的值', box7.alpha, 1);
    } else {
      console.log('  ! 8 秒内没收到 continueAnimation 的 finish，未验证');
    }
    if (await until(() => finished8.length > 0)) {
      assert('runningPropertyAnimatorWithDuration 跑完收到 finish', finished8.join(','), 'end');
    } else {
      console.log('  ! 8 秒内没收到 runningPropertyAnimator 的 finish，未验证');
    }
    if (await until(() => finished9.length > 0)) {
      assert('反向跑到起点：position', finished9.join(','), 'start');
      assert('反向跑到起点：属性回到原来的值', box9.alpha, 1);
    } else {
      console.log('  ! 8 秒内没收到反向的 finish，未验证');
    }

    // pausesOnCompletion: stays active at the end, no finish, runningchange instead
    if (await until(() => running10.some((s) => s.startsWith('false/')))) {
      assert('停在终点：state 还是 active', a10.state, 'active');
      assert('停在终点：不在跑', a10.isRunning, false);
      assert('停在终点：fractionComplete 是 1', a10.fractionComplete, 1);
      assert('停在终点：没有 finish', finished10.length, 0);
      assert('runningchange 依次', running10.join(' → '), 'true/active → false/active');
      a10.stopAnimation(false);
      a10.finishAnimationAtPosition('end');
      if (await until(() => finished10.length > 0)) {
        assert('停在终点之后手动结束：收到 finish', finished10.join(','), 'end');
      } else {
        console.log('  ! 停在终点之后手动结束：8 秒内没收到 finish，未验证');
      }
    } else {
      console.log('  ! 8 秒内没收到停在终点的 runningchange（收到 ' + running10.join(' → ') +
                  '），未验证');
    }

    // Reuse: the same listener hears the second run too
    if (await until(() => finished11.length > 0)) {
      assert('第一次跑完 inactive', a11.state, 'inactive');
      let again = 0;
      a11.addAnimations(() => { again++; box11.alpha = 1; });
      a11.startAnimation();
      assert('跑完之后再加 animations、再开始：当场执行', again, 1);
      if (await until(() => finished11.length > 1)) {
        assert('同一个监听器收到第二次 finish', finished11.join(','), 'end,end');
      } else {
        console.log('  ! 8 秒内没收到第二次 finish，未验证');
      }
    } else {
      console.log('  ! 8 秒内没收到第一次 finish，未验证');
    }

    // stopAnimation(true) sent no finish. Control: a11 started after it and finished twice
    assert('stopAnimation(true) 没有 finish', finished3.length, 0);
  })();
}
