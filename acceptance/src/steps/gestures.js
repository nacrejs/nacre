import { customEventWorks, enumIgnored, ENUM_IGNORED } from '../support.js';
// The other five gesture recognizers: pan (UIPanGestureRecognizer), pinch
// (UIPinchGestureRecognizer), rotation (UIRotationGestureRecognizer), swipe
// (UISwipeGestureRecognizer), screen-edge pan (UIScreenEdgePanGestureRecognizer), plus
// requireGestureRecognizerToFail() on the base class.
//
// Tap and long press are in gesture.js.
//
// The defaults were all measured on the iPhone Air simulator (iOS 27.2) with a probe without a UI,
// not copied from the header comments. Three differ from what one would assume:
//   - Pan's maximumNumberOfTouches defaults to 4294967295 (UINT_MAX), not NSUIntegerMax, so it fits
//     in a JS number and no separate "unlimited" notation is needed
//   - Screen-edge pan's delaysTouchesBegan defaults to true and its maximumNumberOfTouches to 1,
//     both different from its parent class (pan)
//   - With no gesture in progress, setTranslation() doesn't take effect; it still reads back (0, 0)
//
// Gestures can't be triggered from code (unlike controls with sendActionsForControlEvents), so
// events and the data they carry **can't be checked** here: only that subscribing and unsubscribing
// work; real touches need a person.

/** @param {import("../main.js").StepContext} ctx */
export function stepGestures(ctx) {
  console.log('--- 手势识别器：拖动、捏合、旋转、轻扫、屏幕边缘拖动 ---');
  // This step runs after stepWebView, and other steps follow it. Throwing midway must not take them
  // down too
  try {
    run(ctx);
  } catch (err) {
    console.log('  ✗ 这一步中途抛了，后面的断言没跑:',
                err instanceof Error ? err.message : String(err));
  }
}

/**
 * Expects fn to throw a TypeError whose message contains expected.
 *
 * @param {import("../main.js").StepContext["assert"]} assert
 * @param {string} label
 * @param {() => void} fn
 * @param {string} expected
 */
function throwsWith(assert, label, fn, expected) {
  let message = '没有抛';
  try {
    fn();
  } catch (err) {
    message = err instanceof TypeError ? err.message : '抛的不是 TypeError: ' + String(err);
  }
  assert(label, message.includes(expected) ? expected : message, expected);
}

/** @param {import("../main.js").StepContext} ctx */
function run(ctx) {
  const { assert } = ctx;

  // ===== All five classes can be created, with the right inheritance =====
  const pan = new UIPanGestureRecognizer();
  const pinch = new UIPinchGestureRecognizer();
  const rotation = new UIRotationGestureRecognizer();
  const swipe = new UISwipeGestureRecognizer();
  const edge = new UIScreenEdgePanGestureRecognizer();
  assert('拖动是 UIGestureRecognizer', pan instanceof UIGestureRecognizer, true);
  assert('捏合是 UIGestureRecognizer', pinch instanceof UIGestureRecognizer, true);
  assert('旋转是 UIGestureRecognizer', rotation instanceof UIGestureRecognizer, true);
  assert('轻扫是 UIGestureRecognizer', swipe instanceof UIGestureRecognizer, true);
  assert('边缘拖动是 UIPanGestureRecognizer', edge instanceof UIPanGestureRecognizer, true);
  assert('拖动不是边缘拖动', pan instanceof UIScreenEdgePanGestureRecognizer, false);
  assert('捏合不是拖动', /** @type {object} */ (pinch) instanceof UIPanGestureRecognizer, false);

  // The base class's error must mention the new subclasses too
  try {
    new UIGestureRecognizer();
    console.log('  ✗ 基类居然建出来了');
  } catch (err) {
    const message = err instanceof Error ? err.message : '';
    for (const name of ['UIPanGestureRecognizer', 'UIPinchGestureRecognizer',
                        'UIRotationGestureRecognizer', 'UISwipeGestureRecognizer',
                        'UIScreenEdgePanGestureRecognizer']) {
      assert('基类的报错里点了 ' + name, message.includes(name), true);
    }
  }

  // ===== Defaults of the base-class properties on the new classes =====
  /** @type {[string, UIGestureRecognizer, boolean][]} */
  const each = [
    ['拖动', pan, false], ['捏合', pinch, false], ['旋转', rotation, false],
    ['轻扫', swipe, false],
    // Only its delaysTouchesBegan defaults to true (measured)
    ['边缘拖动', edge, true],
  ];
  for (const [name, r, delaysBegan] of each) {
    assert(name + '：默认 state', r.state, 'possible');
    assert(name + '：没挂时 view 是 null', r.view, null);
    assert(name + '：默认 isEnabled', r.isEnabled, true);
    assert(name + '：默认 cancelsTouchesInView', r.cancelsTouchesInView, true);
    assert(name + '：默认 delaysTouchesBegan', r.delaysTouchesBegan, delaysBegan);
    assert(name + '：默认 delaysTouchesEnded', r.delaysTouchesEnded, true);
    assert(name + '：没有触摸时 numberOfTouches', r.numberOfTouches, 0);
  }

  // ===== Pan =====
  console.log('  --- UIPanGestureRecognizer ---');
  assert('拖动：默认最少 1 根手指', pan.minimumNumberOfTouches, 1);
  assert('拖动：默认最多 4294967295 根（UINT_MAX）', pan.maximumNumberOfTouches, 4294967295);
  assert('拖动：allowedScrollTypesMask 默认是空数组',
         Array.isArray(pan.allowedScrollTypesMask) && pan.allowedScrollTypesMask.length, 0);

  pan.minimumNumberOfTouches = 2;
  assert('minimumNumberOfTouches 可写', pan.minimumNumberOfTouches, 2);
  pan.maximumNumberOfTouches = 3;
  assert('maximumNumberOfTouches 可写', pan.maximumNumberOfTouches, 3);
  pan.maximumNumberOfTouches = 4294967295;
  assert('maximumNumberOfTouches 写回默认值', pan.maximumNumberOfTouches, 4294967295);
  pan.minimumNumberOfTouches = 1.9;
  assert('手指数给小数：向零取整', pan.minimumNumberOfTouches, 1);
  throwsWith(assert, '负的手指数被拒', () => { pan.minimumNumberOfTouches = -1; },
             'minimumNumberOfTouches must be a non-negative integer');
  throwsWith(assert, '转不出数的手指数被拒',
             // @ts-expect-error doesn't convert to a number
             () => { pan.maximumNumberOfTouches = 'many'; },
             'maximumNumberOfTouches must be a finite number');
  assert('被拒之后原值没动', pan.minimumNumberOfTouches + ',' + pan.maximumNumberOfTouches,
         '1,4294967295');

  pan.allowedScrollTypesMask = ['discrete', 'continuous'];
  assert('allowedScrollTypesMask 可写', pan.allowedScrollTypesMask.join(','),
         'discrete,continuous');
  pan.allowedScrollTypesMask = ['continuous'];
  assert('allowedScrollTypesMask 只留一个', pan.allowedScrollTypesMask.join(','), 'continuous');
  pan.allowedScrollTypesMask = [];
  assert('allowedScrollTypesMask 写回空数组', pan.allowedScrollTypesMask.length, 0);
  assert('allowedScrollTypesMask 不认识的名字：不抛、值不变', enumIgnored(() => {
    // @ts-expect-error no such value
    pan.allowedScrollTypesMask = ['wheel'];
  }, () => pan.allowedScrollTypesMask), ENUM_IGNORED);
  throwsWith(assert, 'allowedScrollTypesMask 不是数组被拒',
             // @ts-expect-error requires an array
             () => { pan.allowedScrollTypesMask = 'discrete'; },
             'allowedScrollTypesMask needs an array of strings');

  // Translation and velocity. No gesture is in progress, so both are 0
  const canvas = new UIView();
  canvas.frame = new CGRect(0, 0, 200, 200);
  canvas.addGestureRecognizer(pan);
  const t0 = pan.translationInView(canvas);
  assert('translationInView 返回 CGPoint', t0 instanceof CGPoint, true);
  assert('没有手势时位移是 (0, 0)', t0.x + ',' + t0.y, '0,0');
  const tWindow = pan.translationInView(null);
  assert('translationInView(null)：窗口坐标系，也是 (0, 0)', tWindow.x + ',' + tWindow.y, '0,0');
  const v0 = pan.velocityInView(canvas);
  assert('velocityInView 返回 CGPoint', v0 instanceof CGPoint, true);
  assert('没有手势时速度是 (0, 0)', v0.x + ',' + v0.y, '0,0');
  // Measured: with no gesture in progress, it can't be written. This only checks "calling doesn't
  // throw and returns undefined"
  assert('setTranslation 没有返回值',
         pan.setTranslation(new CGPoint(12, 34), { inView: canvas }), undefined);
  const t1 = pan.translationInView(canvas);
  assert('没有手势时 setTranslation 不生效，读回还是 (0, 0)', t1.x + ',' + t1.y, '0,0');
  pan.setTranslation({ x: 1, y: 2 }, { inView: null });
  console.log('  ✓ setTranslation 收普通对象，inView 可以是 null');

  throwsWith(assert, 'setTranslation 不带 inView 被拒',
             // @ts-expect-error missing options
             () => { pan.setTranslation(new CGPoint(0, 0)); },
             'setTranslation needs { inView }');
  throwsWith(assert, 'setTranslation 的点缺字段被拒',
             // @ts-expect-error missing y
             () => { pan.setTranslation({ x: 1 }, { inView: canvas }); },
             'setTranslation is missing y');
  throwsWith(assert, 'translationInView 给的不是视图被拒',
             // @ts-expect-error requires a view or null
             () => { pan.translationInView(5); },
             'translationInView needs a UIView or null');
  throwsWith(assert, 'velocityInView 给的是别的原生对象被拒',
             // @ts-expect-error requires a view or null
             () => { pan.velocityInView(pinch); },
             'velocityInView needs a UIView or null');
  throwsWith(assert, 'setTranslation 的 inView 不是视图被拒',
             // @ts-expect-error requires a view or null
             () => { pan.setTranslation(new CGPoint(0, 0), { inView: 'canvas' }); },
             'setTranslation needs a UIView or null');
  canvas.removeGestureRecognizer(pan);

  // ===== Pinch =====
  console.log('  --- UIPinchGestureRecognizer ---');
  assert('捏合：默认 scale', pinch.scale, 1);
  assert('捏合：没有手势时 velocity', pinch.velocity, 0);
  pinch.scale = 2.5;
  assert('scale 可写', pinch.scale, 2.5);
  // @ts-expect-error the type definition requires a number; the runtime converts
  pinch.scale = '0.5';
  assert('scale 给数字字符串：按数用', pinch.scale, 0.5);
  throwsWith(assert, '转不出数的 scale 被拒',
             // @ts-expect-error doesn't convert to a number
             () => { pinch.scale = 'big'; },
             'scale must be a finite number');
  throwsWith(assert, 'scale 给 Infinity 被拒', () => { pinch.scale = Infinity; },
             'scale must be a finite number');
  assert('被拒之后 scale 没动', pinch.scale, 0.5);
  pinch.scale = 1;
  try {
    // @ts-expect-error velocity is read-only
    pinch.velocity = 3;
    console.log('  ✗ 捏合的 velocity 居然能写');
  } catch (err) {
    console.log('  ✓ 捏合的 velocity 只读:', err instanceof TypeError);
  }

  // ===== Rotation =====
  console.log('  --- UIRotationGestureRecognizer ---');
  assert('旋转：默认 rotation', rotation.rotation, 0);
  assert('旋转：没有手势时 velocity', rotation.velocity, 0);
  rotation.rotation = 1.25;
  assert('rotation 可写', rotation.rotation, 1.25);
  rotation.rotation = -7;
  assert('rotation 可以是负的，也不按一圈折回去', rotation.rotation, -7);
  throwsWith(assert, 'rotation 给 NaN 被拒', () => { rotation.rotation = NaN; },
             'rotation must be a finite number');
  assert('被拒之后 rotation 没动', rotation.rotation, -7);
  rotation.rotation = 0;
  try {
    // @ts-expect-error velocity is read-only
    rotation.velocity = 3;
    console.log('  ✗ 旋转的 velocity 居然能写');
  } catch (err) {
    console.log('  ✓ 旋转的 velocity 只读:', err instanceof TypeError);
  }

  // ===== Swipe =====
  console.log('  --- UISwipeGestureRecognizer ---');
  assert('轻扫：默认 1 根手指', swipe.numberOfTouchesRequired, 1);
  assert('轻扫：默认方向是数组', Array.isArray(swipe.direction), true);
  assert('轻扫：默认往右', swipe.direction.join(','), 'right');
  swipe.direction = ['left'];
  assert('direction 可写', swipe.direction.join(','), 'left');
  swipe.direction = ['up', 'down'];
  assert('direction 可以给多个', swipe.direction.join(','), 'up,down');
  // The order read out is bit order (right, left, up, down), not the order written
  swipe.direction = ['down', 'right'];
  assert('direction 读出来按固定顺序', swipe.direction.join(','), 'right,down');
  swipe.direction = ['right', 'left', 'up', 'down'];
  assert('direction 四个都给', swipe.direction.join(','), 'right,left,up,down');
  // Measured: UIKit accepts an empty direction (value 0), so it isn't stopped here either
  swipe.direction = [];
  assert('direction 给空数组：收下', swipe.direction.length, 0);
  swipe.direction = ['right'];
  // One unrecognized name in the array: the whole assignment has no effect, rather than applying
  // only the recognized one
  assert('direction 不认识的名字：不抛、值不变', enumIgnored(() => {
    // @ts-expect-error no such direction
    swipe.direction = ['right', 'diagonal'];
  }, () => swipe.direction), ENUM_IGNORED);
  throwsWith(assert, 'direction 不是数组被拒',
             // @ts-expect-error requires an array
             () => { swipe.direction = 'left'; },
             'direction needs an array of strings');
  assert('被拒之后 direction 没动', swipe.direction.join(','), 'right');
  swipe.numberOfTouchesRequired = 2;
  assert('轻扫的 numberOfTouchesRequired 可写', swipe.numberOfTouchesRequired, 2);
  swipe.numberOfTouchesRequired = 1;
  throwsWith(assert, '轻扫：负的手指数被拒', () => { swipe.numberOfTouchesRequired = -1; },
             'numberOfTouchesRequired must be a non-negative integer');

  // ===== Screen-edge pan =====
  console.log('  --- UIScreenEdgePanGestureRecognizer ---');
  assert('边缘拖动：edges 默认是数组', Array.isArray(edge.edges), true);
  assert('边缘拖动：edges 默认是空的', edge.edges.length, 0);
  // The parent class's defaults are different here (measured)
  assert('边缘拖动：默认最少 1 根手指', edge.minimumNumberOfTouches, 1);
  assert('边缘拖动：默认最多 1 根手指', edge.maximumNumberOfTouches, 1);
  edge.edges = ['left'];
  assert('edges 可写', edge.edges.join(','), 'left');
  // The order read out is bit order: top, left, bottom, right
  edge.edges = ['right', 'top'];
  assert('edges 读出来按固定顺序', edge.edges.join(','), 'top,right');
  edge.edges = ['top', 'left', 'bottom', 'right'];
  assert('edges 四条边都给', edge.edges.join(','), 'top,left,bottom,right');
  edge.edges = [];
  assert('edges 写回空数组', edge.edges.length, 0);
  // ObjC has UIRectEdgeAll; there's no such name here: write out all four edges
  assert("edges 没有 'all' 这个名字：不抛、值不变", enumIgnored(() => {
    // @ts-expect-error there is no all
    edge.edges = ['all'];
  }, () => edge.edges), ENUM_IGNORED);
  throwsWith(assert, 'edges 不是数组被拒',
             // @ts-expect-error requires an array
             () => { edge.edges = 'left'; },
             'edges needs an array of strings');
  const te = edge.translationInView(null);
  assert('边缘拖动也有 translationInView', te.x + ',' + te.y, '0,0');
  assert('捏合上没有 translationInView', 'translationInView' in pinch, false);
  assert('拖动上没有 edges', 'edges' in pan, false);

  // ===== Relations between gestures: waiting for another to fail =====
  console.log('  --- requireGestureRecognizerToFail ---');
  const single = new UITapGestureRecognizer();
  const double = new UITapGestureRecognizer();
  double.numberOfTapsRequired = 2;
  assert('requireGestureRecognizerToFail 没有返回值',
         single.requireGestureRecognizerToFail(double), undefined);
  // Works across kinds too: pan waits for swipe to fail
  pan.requireGestureRecognizerToFail(swipe);
  console.log('  ✓ 不同种类的识别器之间也能建这个关系');
  throwsWith(assert, 'requireGestureRecognizerToFail 给的是视图被拒',
             // @ts-expect-error requires a recognizer
             () => { single.requireGestureRecognizerToFail(new UIView()); },
             'requireGestureRecognizerToFail needs a UIGestureRecognizer');
  throwsWith(assert, 'requireGestureRecognizerToFail 给 null 被拒',
             // @ts-expect-error requires a recognizer
             () => { single.requireGestureRecognizerToFail(null); },
             'requireGestureRecognizerToFail needs a UIGestureRecognizer');
  assert('建了关系，两边的 state 都没被碰', single.state + ',' + double.state,
         'possible,possible');

  // ===== Attaching and detaching: reading back gives the original class =====
  const holder = new UIView();
  for (const r of [pan, pinch, rotation, swipe, edge]) holder.addGestureRecognizer(r);
  const listed = holder.gestureRecognizers;
  assert('五个都挂上了', listed.length, 5);
  assert('挂上之后 view 指回来', pan.view === holder, true);
  assert('读出来是同一个包装', listed[0] === pan && listed[4] === edge, true);
  assert('读出来的类没丢', [
    listed[0] instanceof UIPanGestureRecognizer,
    listed[1] instanceof UIPinchGestureRecognizer,
    listed[2] instanceof UIRotationGestureRecognizer,
    listed[3] instanceof UISwipeGestureRecognizer,
    listed[4] instanceof UIScreenEdgePanGestureRecognizer,
  ].join(','), 'true,true,true,true,true');
  for (const r of [pan, pinch, rotation, swipe, edge]) holder.removeGestureRecognizer(r);
  assert('摘掉之后视图上没有了', holder.gestureRecognizers.length, 0);

  // ===== The system's own recognizers are wrapped as their nearest public superclass =====
  //
  // Measured: a scroll view comes with seven recognizers as soon as it's created; the pan one is
  // UIScrollViewPanGestureRecognizer (a private subclass of UIPanGestureRecognizer). Before pan was
  // bound, it read out as UIGestureRecognizer.
  //
  // Its touch-count limits are set by UIKit itself and change, so the exact numbers aren't checked
  // below:
  //   a scroll view that can't zoom (the kind created here)  1 and 4294967295, same as a pan
  //                                                          you create
  //   a scroll view with a zoom range set                    1 and 2 (UIKit caps the maximum at 2)
  // The probe and the App measured the same. This assertion originally expected '1,2', which the
  // probe read after setting a zoom range first; applied to a scroll view without zoom, that's
  // wrong. The zoom range can't be set from JS now, so the second case can't be checked here.
  const scroller = new UIScrollView();
  const systemPans = scroller.gestureRecognizers.filter(
    (r) => r instanceof UIPanGestureRecognizer);
  assert('滚动视图自带一个拖动识别器，读出来是 UIPanGestureRecognizer',
         systemPans.length, 1);
  assert('它不是边缘拖动',
         systemPans.length === 1 && systemPans[0] instanceof UIScreenEdgePanGestureRecognizer,
         false);
  if (systemPans.length === 1) {
    const systemPan = /** @type {UIPanGestureRecognizer} */ (systemPans[0]);
    const least = systemPan.minimumNumberOfTouches;
    const most = systemPan.maximumNumberOfTouches;
    // What's checked is "pan properties can be read on the system's recognizer": they read as
    // integers, and the maximum is no less than the minimum
    assert('系统的拖动识别器上读得到拖动的属性',
           Number.isInteger(least) && Number.isInteger(most) && least >= 1 && most >= least,
           true);
    console.log('  ✓ 系统的拖动识别器：最少 ' + least + ' 根手指，最多 ' + most + ' 根');
    assert('它挂在那个滚动视图上', systemPan.view === scroller, true);
  }

  // ===== Subscribing and unsubscribing =====
  const noop = () => {};
  for (const [name, r] of each) {
    for (const type of /** @type {const} */ (['began', 'changed', 'ended', 'cancelled'])) {
      r.addEventListener(type, noop);
      r.removeEventListener(type, noop);
    }
    assert(name + '：四个事件名都能订、能退', r.state, 'possible');
  }
  assert('不认识的事件名当自定义事件', customEventWorks(swipe, 'not-a-real-event'), '收到一次');

  // ===== On screen: three pads, waiting for real touches =====
  //
  // The logs below all depend on a person touching; none of them appear in an automated run:
  //   left (indigo)   drag the orange square inside → the square follows the finger. began
  //                   records the start point, changed computes the position from the
  //                   event's translation
  //   middle (teal)   pinch or rotate the square inside with two fingers → it scales or
  //                   rotates. Two recognizers on the same view don't recognize simultaneously
  //                   by default (that needs the delegate, not doable yet), so in one touch
  //                   usually only the one recognized first logs
  //   right (gray)    swipe left or right → one line each
  //   drag in from the section's right edge → screen-edge pan
  // This section is inside a vertical scroll view. Whether a drag on a pad or the scroll view's own
  // drag wins hasn't been checked.
  const host = ctx.section('手势：拖、捏、转、扫（左：拖方块；中：两指捏和转；右：左右扫）', 120);

  /** @param {number} x @param {UIColor} color */
  const makePad = (x, color) => {
    const pad = new UIView();
    pad.frame = new CGRect(x, 0, 110, 120);
    pad.backgroundColor = color;
    pad.layer.cornerRadius = 10;
    host.addSubview(pad);
    return pad;
  };
  /** @param {UIView} pad */
  const makeChip = (pad) => {
    const chip = new UIView();
    chip.frame = new CGRect(35, 40, 40, 40);
    chip.backgroundColor = UIColor.systemOrangeColor;
    chip.layer.cornerRadius = 6;
    pad.addSubview(chip);
    return chip;
  };
  /** @param {CGPoint} p */
  const show = (p) => '(' + p.x.toFixed(1) + ', ' + p.y.toFixed(1) + ')';

  // ---- Left: drag ----
  const dragPad = makePad(16, UIColor.systemIndigoColor);
  const dragChip = makeChip(dragPad);
  const drag = new UIPanGestureRecognizer();
  let dragStart = dragChip.center;
  let dragChanges = 0;
  drag.addEventListener('began', (e) => {
    const { location, translation } = /** @type {UIPanGestureRecognizerEvent} */ (e);
    dragStart = dragChip.center;
    dragChanges = 0;
    if (translation) {
      console.log('  ✓ 真实触摸：拖动 began，location = ' + location +
                  '，translation = ' + show(translation));
    }
  });
  drag.addEventListener('changed', (e) => {
    const { translation } = /** @type {UIPanGestureRecognizerEvent} */ (e);
    dragChanges += 1;
    if (translation) {
      dragChip.center = new CGPoint(dragStart.x + translation.x, dragStart.y + translation.y);
    }
  });
  drag.addEventListener('ended', (e) => {
    const { translation, velocity, numberOfTouches } =
      /** @type {UIPanGestureRecognizerEvent} */ (e);
    // Reading the recognizer in the callback, to compare with the value the event carries: the
    // gesture has already ended, so it most likely reads 0
    const late = drag.translationInView(dragPad);
    if (translation && velocity) {
      console.log('  ✓ 真实触摸：拖动 ended，translation = ' + show(translation) +
                  '，velocity = ' + show(velocity) + ' pt/s，中间 changed ' + dragChanges +
                  ' 次，numberOfTouches = ' + numberOfTouches +
                  '；回调里读 translationInView = ' + show(late) +
                  '，state = ' + drag.state);
    }
  });
  drag.addEventListener('cancelled', () => {
    console.log('  ✓ 真实触摸：拖动 cancelled');
  });
  dragPad.addGestureRecognizer(drag);

  // ---- Middle: pinch and rotate ----
  const zoomPad = makePad(134, UIColor.systemTealColor);
  const zoomChip = makeChip(zoomPad);
  let scaleNow = 1;
  let angleNow = 0;
  const apply = () => {
    zoomChip.transform =
      CGAffineTransform.scale(scaleNow).concat(CGAffineTransform.rotation(angleNow));
  };
  const zoom = new UIPinchGestureRecognizer();
  zoom.addEventListener('began', (e) => {
    const { scale } = /** @type {UIPinchGestureRecognizerEvent} */ (e);
    console.log('  ✓ 真实触摸：捏合 began，scale = ' + scale);
  });
  zoom.addEventListener('changed', (e) => {
    scaleNow = /** @type {UIPinchGestureRecognizerEvent} */ (e).scale;
    apply();
  });
  zoom.addEventListener('ended', (e) => {
    const { scale, velocity, numberOfTouches } =
      /** @type {UIPinchGestureRecognizerEvent} */ (e);
    console.log('  ✓ 真实触摸：捏合 ended，scale = ' + scale + '，velocity = ' + velocity +
                ' /s，numberOfTouches = ' + numberOfTouches +
                '；回调里读识别器的 scale = ' + zoom.scale);
  });
  zoomPad.addGestureRecognizer(zoom);

  const turn = new UIRotationGestureRecognizer();
  turn.addEventListener('began', (e) => {
    const { rotation: angle } = /** @type {UIRotationGestureRecognizerEvent} */ (e);
    console.log('  ✓ 真实触摸：旋转 began，rotation = ' + angle + ' 弧度');
  });
  turn.addEventListener('changed', (e) => {
    angleNow = /** @type {UIRotationGestureRecognizerEvent} */ (e).rotation;
    apply();
  });
  turn.addEventListener('ended', (e) => {
    const { rotation: angle, velocity } = /** @type {UIRotationGestureRecognizerEvent} */ (e);
    console.log('  ✓ 真实触摸：旋转 ended，rotation = ' + angle + ' 弧度，velocity = ' +
                velocity + ' 弧度/s；回调里读识别器的 rotation = ' + turn.rotation);
  });
  zoomPad.addGestureRecognizer(turn);

  // ---- Right: swipe ----
  // One recognizer can recognize several directions, but doesn't say which one it saw. To tell left
  // from right, create one per direction
  const swipePad = makePad(252, UIColor.systemGray3Color);
  for (const way of /** @type {const} */ (['left', 'right'])) {
    const flick = new UISwipeGestureRecognizer();
    flick.direction = [way];
    flick.addEventListener('ended', (e) => {
      const { location, numberOfTouches } = /** @type {UIGestureRecognizerEvent} */ (e);
      console.log('  ✓ 真实触摸：轻扫 ended，方向 ' + way + '，location = ' + location +
                  '，numberOfTouches = ' + numberOfTouches);
    });
    swipePad.addGestureRecognizer(flick);
  }

  // ---- The section's right edge ----
  // The left edge is left for the navigation controller's swipe-back
  const fromRight = new UIScreenEdgePanGestureRecognizer();
  fromRight.edges = ['right'];
  fromRight.addEventListener('began', (e) => {
    const { location } = /** @type {UIPanGestureRecognizerEvent} */ (e);
    console.log('  ✓ 真实触摸：屏幕右边缘拖动 began，location = ' + location);
  });
  fromRight.addEventListener('ended', (e) => {
    const { translation } = /** @type {UIPanGestureRecognizerEvent} */ (e);
    if (translation) {
      console.log('  ✓ 真实触摸：屏幕右边缘拖动 ended，translation = ' + show(translation));
    }
  });
  host.addGestureRecognizer(fromRight);

  assert('三块板子上一共挂了 5 个识别器',
         dragPad.gestureRecognizers.length + zoomPad.gestureRecognizers.length +
         swipePad.gestureRecognizers.length, 5);
  assert('区块上挂了边缘拖动', host.gestureRecognizers.length, 1);
  console.log('  ✓ 三块板子已上屏，等着被拖、捏、转、扫（这些要人来点）');
}
