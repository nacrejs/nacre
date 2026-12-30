// Acceptance step for synchronous cancelable touch events, MotionEvent (px),
// longclick, performHapticFeedback, requestDisallowInterceptTouchEvent, and touchIntercept.

/** @param {() => unknown} fn */
function thrown(fn) {
  try {
    fn();
    return null;
  } catch (err) {
    return err;
  }
}

/** @param {number} ms */
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

/**
 * @param {{ assert: (name: string, actual: unknown, expected: unknown) => void, activity?: Activity }} ctx
 */
export async function stepTouch(ctx) {
  const { assert, activity } = ctx;
  if (!activity) return;

  // 1. Event classes validation
  const me = new MotionEvent('touchstart', {
    cancelable: true,
    downTime: 10,
    eventTime: 20,
    pointers: [{ id: 1, x: 50, y: 80, toolType: 'finger' }],
  });
  assert('touch: MotionEvent.pointers[0].x 为 50', me.pointers[0].x, 50);
  assert('touch: MotionEvent.pointers[0].toolType === finger', me.pointers[0].toolType, 'finger');
  assert('touch: MotionEvent.cancelable === true', me.cancelable, true);

  const tie = new TouchInterceptEvent('touchintercept', { motionEvent: me, cancelable: true });
  assert('touch: TouchInterceptEvent.motionEvent === me', tie.motionEvent, me);

  // 2. View & ViewGroup touch properties
  const root = new LinearLayout(activity);
  // Keep touch targets below the edge-to-edge status bar so adb input tap hits the app window.
  root.setPadding(80, 400, 80, 80);
  const btn = new TextView(activity);
  btn.text = 'TouchStepTarget';
  btn.isClickable = true;
  btn.isLongClickable = true;
  btn.isHapticFeedbackEnabled = true;
  btn.setPadding(60, 60, 60, 60);
  btn.setTextSize(0, 60);

  assert('touch: View.isLongClickable === true', btn.isLongClickable, true);
  assert('touch: View.isHapticFeedbackEnabled === true', btn.isHapticFeedbackEnabled, true);

  // touchIntercept enum round-trip & invalid warning
  assert('touch: LinearLayout.touchIntercept 默认为 none', root.touchIntercept, 'none');
  for (const mode of /** @type {const} */ (['always', 'vertical', 'horizontal', 'drag', 'none'])) {
    root.touchIntercept = mode;
    assert('touch: touchIntercept 可设为 ' + mode, root.touchIntercept, mode);
  }
  root.touchIntercept = /** @type {any} */ ('invalidMode');
  assert('touch: touchIntercept 非法值忽略且保持 none', root.touchIntercept, 'none');

  // VelocityTracker & ScaleGestureDetector basics
  const vt = VelocityTracker.obtain();
  assert('touch: VelocityTracker.obtain() 返回 VelocityTracker 实例', vt instanceof VelocityTracker, true);
  vt.addMovement(me);
  vt.computeCurrentVelocity(1000);
  assert('touch: VelocityTracker getXVelocity/getYVelocity 返回有限数值', Number.isFinite(vt.getXVelocity()) && Number.isFinite(vt.getYVelocity()), true);
  vt.recycle();
  assert('touch: VelocityTracker recycle 后调用抛 TypeError', thrown(() => vt.computeCurrentVelocity(1000)) instanceof TypeError, true);

  const sgd = new ScaleGestureDetector(activity);
  assert('touch: ScaleGestureDetector 默认 isInProgress === false', sgd.isInProgress, false);
  sgd.isQuickScaleEnabled = false;
  assert('touch: ScaleGestureDetector isQuickScaleEnabled 可读写', sgd.isQuickScaleEnabled, false);
  let sawInterceptNone = false;
  /** @type {Array<{ type: string, actionIndex: number | null }>} */
  const interceptEventsSeen = [];
  const onNoneIntercept = (/** @type {TouchInterceptEvent} */ e) => {
    sawInterceptNone = true;
    interceptEventsSeen.push({
      type: e.motionEvent ? e.motionEvent.type : '',
      actionIndex: e.motionEvent ? e.motionEvent.actionIndex : null,
    });
  };
  root.addEventListener('touchintercept', onNoneIntercept);

  root.addView(btn);
  btn.requestDisallowInterceptTouchEvent(true);
  btn.requestDisallowInterceptTouchEvent(false);

  // performHapticFeedback
  assert('touch: performHapticFeedback 合法值返回 boolean', typeof btn.performHapticFeedback('keyboardTap', { ignoreViewSetting: true }), 'boolean');
  assert('touch: performHapticFeedback 非法值抛 TypeError', thrown(() => btn.performHapticFeedback(/** @type {any} */ ('bogus'))) instanceof TypeError, true);

  // hasOnClickListeners / hasOnLongClickListeners
  assert('touch: 无监听时 hasOnClickListeners === false', btn.hasOnClickListeners(), false);
  const noopClick = () => {};
  btn.addEventListener('click', noopClick);
  assert('touch: 订阅 click 后 hasOnClickListeners === true', btn.hasOnClickListeners(), true);
  btn.removeEventListener('click', noopClick);
  assert('touch: 退订 click 后 hasOnClickListeners === false', btn.hasOnClickListeners(), false);

  // longclick synchronous cancelable via performLongClick()
  let longClickCount = 0;
  /** @param {Event} e */
  const onLong = (e) => {
    longClickCount += 1;
    assert('touch: longclick 事件 cancelable === true', e.cancelable, true);
    e.preventDefault();
  };
  btn.addEventListener('longclick', onLong);
  assert('touch: 订阅 longclick 后 hasOnLongClickListeners === true', btn.hasOnLongClickListeners(), true);
  const longHandled = btn.performLongClick();
  assert('touch: longclick preventDefault() 后 performLongClick() 返回 true', longHandled && longClickCount === 1, true);
  btn.removeEventListener('longclick', onLong);

  // 3. Real device finger taps: verify sync-cancel preventDefault suppresses click
  /** @type {Promise<void>} */
  const laidOut = new Promise((resolve) => {
    btn.addEventListener('layout', () => resolve(), { once: true });
    setTimeout(resolve, 2000);
  });
  activity.setContentView(root);
  await laidOut;

  let clickCount = 0;
  const onClick = () => { clickCount += 1; };
  btn.addEventListener('click', onClick);

  let canceledDown = false;
  let downPxX = -1;
  /** @param {MotionEvent} e */
  const cancelingTouchStart = (e) => {
    assert('touch: 真实触控 touchstart cancelable === true', e.cancelable, true);
    e.preventDefault();
    canceledDown = e.defaultPrevented;
    downPxX = e.pointers.length > 0 ? e.pointers[0].x : -1;
  };
  btn.addEventListener('touchstart', cancelingTouchStart);

  console.log('[acceptance] tap TouchStepTarget');
  for (let i = 0; i < 60 && !canceledDown; i += 1) await sleep(100);
  await sleep(150);

  assert('touch: 真机点击收到 touchstart 并成功 preventDefault()', canceledDown, true);
  assert('touch: 真机触控指针 x 为有效 px 坐标', downPxX >= 0, true);
  assert('touch: touchstart preventDefault() 阻止了本次 click 触发', clickCount, 0);

  // Second real tap without preventDefault(): click must fire normally
  btn.removeEventListener('touchstart', cancelingTouchStart);
  let sawDownNoCancel = false;
  let sawUp = false;
  const passTouchStart = () => { sawDownNoCancel = true; };
  const passTouchEnd = () => { sawUp = true; };
  btn.addEventListener('touchstart', passTouchStart);
  btn.addEventListener('touchend', passTouchEnd);

  console.log('[acceptance] tap TouchStepTarget');
  for (let i = 0; i < 60 && (clickCount === 0 || !sawUp); i += 1) await sleep(100);

  assert('touch: 未 preventDefault 的真实点击收到 touchstart 和 touchend', sawDownNoCancel && sawUp, true);
  assert('touch: 未 preventDefault 的真实点击正常触发了 click', clickCount, 1);
  assert('touch: touchIntercept=none 时仍收到 touchintercept 事件且保留真实 motionEvent.type', sawInterceptNone && interceptEventsSeen.some((x) => x.type === 'touchstart'), true);
  assert('touch: 单指 touchstart motionEvent.actionIndex === 0', interceptEventsSeen.find((x) => x.type === 'touchstart')?.actionIndex ?? null, 0);

  root.removeEventListener('touchintercept', onNoneIntercept);
  btn.removeEventListener('touchstart', passTouchStart);
  btn.removeEventListener('touchend', passTouchEnd);
  btn.removeEventListener('click', onClick);

  // Non-clickable view subscribing touch events takes over the gesture without preventDefault()
  btn.isClickable = false;
  let passiveTouchMoveCount = 0;
  let passiveTouchEnd = false;
  const onPassiveStart = () => {};
  const onPassiveMove = () => { passiveTouchMoveCount += 1; };
  const onPassiveEnd = () => { passiveTouchEnd = true; };
  btn.addEventListener('touchstart', onPassiveStart);
  btn.addEventListener('touchmove', onPassiveMove);
  btn.addEventListener('touchend', onPassiveEnd);
  // Real tap on non-clickable btn still receives touchend
  console.log('[acceptance] tap TouchStepTarget');
  for (let i = 0; i < 60 && !passiveTouchEnd; i += 1) await sleep(100);
  assert('touch: 非 clickable 视图仅监听触摸事件也能接管并收到 touchend', passiveTouchEnd && passiveTouchMoveCount >= 0, true);
  btn.removeEventListener('touchstart', onPassiveStart);
  btn.removeEventListener('touchmove', onPassiveMove);
  btn.removeEventListener('touchend', onPassiveEnd);
  btn.isClickable = true;
}
