import { customEventWorks } from '../support.js';
// Gesture recognizers: tap (UITapGestureRecognizer), long press (UILongPressGestureRecognizer).

/** @param {import("../main.js").StepContext} ctx */

export function stepGesture(ctx) {
  const { assert, vc } = ctx;
  // ===== Gesture recognizers =====
  //
  // It isn't a view; it's an object attached to a view. Before this, only UIControl could receive
  // taps; with it, any view can be tapped, and a recognizer receives touches on the view **and all
  // its subviews**, so one on the root plus hitTest lets JS do its own bubbling.
  console.log('--- 手势识别器 ---');

  // ---- The base class can't be created directly ----
  try {
    new UIGestureRecognizer();
    console.log('  ✗ 基类居然建出来了');
  } catch (err) {
    console.log('  ✓ 基类不能 new:', err.message);
  }

  // ---- Defaults (checked against the header) ----
  const tap = new UITapGestureRecognizer();
  assert('点按是 UIGestureRecognizer', tap instanceof UIGestureRecognizer, true);
  assert('它不是视图', /** @type {object} */ (tap) instanceof UIView, false);
  assert('默认 state', tap.state, 'possible');
  assert('没挂时 view 是 null', tap.view, null);
  assert('默认 isEnabled', tap.isEnabled, true);
  assert('默认 cancelsTouchesInView', tap.cancelsTouchesInView, true);
  assert('默认 delaysTouchesBegan', tap.delaysTouchesBegan, false);
  assert('默认 delaysTouchesEnded', tap.delaysTouchesEnded, true);
  assert('没有触摸时 numberOfTouches', tap.numberOfTouches, 0);
  assert('点按：默认点 1 下', tap.numberOfTapsRequired, 1);
  assert('点按：默认 1 根手指', tap.numberOfTouchesRequired, 1);

  const press = new UILongPressGestureRecognizer();
  assert('长按是 UIGestureRecognizer', press instanceof UIGestureRecognizer, true);
  assert('长按：默认按住 0.5 秒', press.minimumPressDuration, 0.5);
  assert('长按：默认允许挪 10 点', press.allowableMovement, 10);
  assert('长按：默认先点 0 下', press.numberOfTapsRequired, 0);
  assert('长按：默认 1 根手指', press.numberOfTouchesRequired, 1);

  // ---- Reads and writes ----
  tap.numberOfTapsRequired = 2;
  assert('numberOfTapsRequired 可写', tap.numberOfTapsRequired, 2);
  tap.numberOfTapsRequired = 1;
  tap.numberOfTouchesRequired = 2;
  assert('numberOfTouchesRequired 可写', tap.numberOfTouchesRequired, 2);
  tap.numberOfTouchesRequired = 1;
  tap.isEnabled = false;
  assert('isEnabled 可写', tap.isEnabled, false);
  tap.isEnabled = true;
  tap.cancelsTouchesInView = false;
  assert('cancelsTouchesInView 可写', tap.cancelsTouchesInView, false);
  tap.cancelsTouchesInView = true;
  tap.delaysTouchesBegan = true;
  assert('delaysTouchesBegan 可写', tap.delaysTouchesBegan, true);
  tap.delaysTouchesBegan = false;
  tap.delaysTouchesEnded = false;
  assert('delaysTouchesEnded 可写', tap.delaysTouchesEnded, false);
  tap.delaysTouchesEnded = true;
  press.minimumPressDuration = 0.3;
  assert('minimumPressDuration 可写', press.minimumPressDuration, 0.3);
  press.allowableMovement = 20;
  assert('allowableMovement 可写', press.allowableMovement, 20);
  press.numberOfTapsRequired = 1;
  assert('长按的 numberOfTapsRequired 可写', press.numberOfTapsRequired, 1);
  press.numberOfTapsRequired = 0;

  // ---- Invalid writes must throw ----
  try {
    tap.numberOfTapsRequired = -1;
    console.log('  ✗ 负的次数居然收下了，读回来是', tap.numberOfTapsRequired);
  } catch (err) {
    console.log('  ✓ 负的次数被拒:', err.message);
  }
  // Types are converted per Web IDL: fractions are truncated to integers, numeric strings are used
  // as numbers.
  // Only values that don't convert to a finite number throw; negative numbers are a value-range
  // issue and are still rejected by native
  tap.numberOfTapsRequired = 2.9;
  assert('次数给小数：向零取整', tap.numberOfTapsRequired, 2);
  tap.numberOfTapsRequired = 1;
  // @ts-expect-error the type definition still requires a number; the runtime converts
  press.minimumPressDuration = '0.4';
  assert('时长给数字字符串：按数用', press.minimumPressDuration, 0.4);
  try {
    // @ts-expect-error doesn't convert to a number
    press.minimumPressDuration = 'soon';
    console.log('  ✗ 转不出数的时长居然收下了');
  } catch (err) {
    console.log('  ✓ 转不出数的时长被拒:', err.message);
  }
  assert('被拒之后原值没动', press.minimumPressDuration, 0.4);
  try {
    // @ts-expect-error state is read-only
    tap.state = 'ended';
    console.log('  ✗ state 居然能写');
  } catch (err) {
    console.log('  ✓ state 只读:', err instanceof TypeError);
  }
  // An unrecognized event name is not rejected; it's treated as a custom event (like EventTarget in
  // browsers)
  assert('手势识别器：不认识的事件名当自定义事件', customEventWorks(tap, 'not-a-real-event'), '收到一次');

  // ---- Attaching and detaching ----
  const a = new UIView();
  const b = new UIView();
  assert('没挂识别器的视图：空数组', a.gestureRecognizers.length, 0);
  a.addGestureRecognizer(tap);
  assert('挂上之后 view 指回来', tap.view === a, true);
  assert('视图上有它', a.gestureRecognizers.length, 1);
  assert('读出来是同一个包装', a.gestureRecognizers[0] === tap, true);
  a.addGestureRecognizer(tap);
  assert('重复挂不会变成两个', a.gestureRecognizers.length, 1);
  // A recognizer can be on only one view at a time
  b.addGestureRecognizer(tap);
  assert('挂到另一个视图：view 换过去', tap.view === b, true);
  assert('原来那个视图上没有了', a.gestureRecognizers.length, 0);
  b.removeGestureRecognizer(tap);
  assert('摘掉之后 view 是 null', tap.view, null);
  assert('视图上也没有了', b.gestureRecognizers.length, 0);
  try {
    // @ts-expect-error requires a recognizer
    a.addGestureRecognizer(new UIView());
    console.log('  ✗ 把视图当识别器居然通过了');
  } catch (err) {
    console.log('  ✓ 参数不是识别器被拒:', err.message);
  }

  // ---- Subscribing and unsubscribing ----
  const noop = () => {};
  for (const type of /** @type {const} */ (['began', 'changed', 'ended', 'cancelled'])) {
    press.addEventListener(type, noop);
    press.removeEventListener(type, noop);
  }
  assert('四个事件名都能订、能退，state 没被碰', press.state, 'possible');

  // ---- On screen: a container that can be tapped and long-pressed, waiting for real touches ----
  //
  // The container is a plain UIView holding a plain child block and a UIButton. The recognizers are
  // on the container.
  // Three things to check by eye:
  //   tap the child block       → the container's tap fires, and hitTest finds the child block
  //                               (the basis for JS doing its own bubbling)
  //   tap the button            → only the button's own touchupinside; the container's tap
  //                               doesn't fire
  //   long-press the container  → began, then ended on release
  const pad = new UIView();
  pad.frame = new CGRect(16, 0, 140, 56);
  pad.backgroundColor = UIColor.systemIndigoColor;
  pad.layer.cornerRadius = 10;
  const chip = new UIView();
  chip.frame = new CGRect(8, 8, 40, 40);
  chip.backgroundColor = UIColor.systemOrangeColor;
  chip.layer.cornerRadius = 6;
  pad.addSubview(chip);
  const button = UIButton.buttonWithType('system');
  button.frame = new CGRect(60, 8, 72, 40);
  button.setTitle('按钮', { forState: ['normal'] });
  button.setTitleColor(UIColor.whiteColor, { forState: ['normal'] });
  pad.addSubview(button);
  ctx.section('手势：点按、长按（点它、按住它）', 56).addSubview(pad);

  /** @param {UIView|null} hit */
  const nameOf = (hit) =>
    hit === chip ? '子块' : hit === button ? '按钮' : hit === pad ? '容器本身' : '别的视图';

  const padTap = new UITapGestureRecognizer();
  padTap.addEventListener('ended', (e) => {
    const { location, numberOfTouches } = /** @type {UIGestureRecognizerEvent} */ (e);
    const hit = location === null ? null : pad.hitTest(location);
    console.log('  ✓ 真实触摸：点按 ended，location = ' + location +
                '，hitTest 落在' + nameOf(hit) + '，numberOfTouches = ' + numberOfTouches +
                '，回调里读 state = ' + padTap.state);
  });
  pad.addGestureRecognizer(padTap);

  const padPress = new UILongPressGestureRecognizer();
  let moved = 0;
  padPress.addEventListener('began', (e) => {
    const { location } = /** @type {UIGestureRecognizerEvent} */ (e);
    moved = 0;
    console.log('  ✓ 真实触摸：长按 began，location = ' + location +
                '，回调里读 state = ' + padPress.state);
  });
  padPress.addEventListener('changed', () => { moved += 1; });
  padPress.addEventListener('ended', (e) => {
    const { location, numberOfTouches } = /** @type {UIGestureRecognizerEvent} */ (e);
    console.log('  ✓ 真实触摸：长按 ended，location = ' + location +
                '，中间 changed ' + moved + ' 次，numberOfTouches = ' + numberOfTouches);
  });
  padPress.addEventListener('cancelled', () => {
    console.log('  ✓ 真实触摸：长按 cancelled');
  });
  pad.addGestureRecognizer(padPress);

  button.addEventListener('touchupinside', () => {
    console.log('  ✓ 真实触摸：按钮自己收到 touchupinside（容器的点按不该跟着触发）');
  });

  assert('容器上挂了两个识别器', pad.gestureRecognizers.length, 2);
  console.log('  ✓ 靛蓝色容器已上屏（橙色子块 + 按钮），等着被点和长按');
}
