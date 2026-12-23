// Pinch zoom on a scroll view: which subview zooms (viewForZooming) and the three zoom events.
//
// When it is about to zoom, the system asks the scroll view's delegate on the spot which subview
// to zoom (viewForZoomingInScrollView:). The question carries nothing but the scroll view itself,
// so the answer doesn't depend on the call: it is a property JS sets beforehand, and native answers
// from it without entering JS. With no view (the default) the system doesn't zoom.
//
// The zoom notifications are events dispatched one turn later, not cancelable, with no data:
// zoombegin, zoom, zoomend. The view is read from viewForZooming and the scale from zoomScale.
//
// A real pinch needs two fingers. setZoomScale / zoomToRect / zoomScale go through the same
// delegate calls: a non-animated zoom calls only scrollViewDidZoom:, an animated one calls
// willBeginZooming, didZoom (once, already at the final scale) and, when the animation finishes,
// didEndZooming (measured on a device).

import { collectGarbage, customEventWorks } from '../support.js';

/** @param {number} ms */
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

/** @param {() => unknown} fn */
function thrown(fn) {
  try {
    fn();
    return '没抛';
  } catch (err) {
    return err instanceof Error ? err.name + ': ' + err.message : String(err);
  }
}

/** @param {CGRect} r */
const sizeOf = (r) => r.width + 'x' + r.height;

/**
 * The first time `type` reaches `target` after this call, or null when `ms` passes first.
 * @param {EventTarget} target
 * @param {string} type
 * @param {number} ms
 * @returns {Promise<Event | null>}
 */
function next(target, type, ms) {
  return new Promise((resolve) => {
    /** @param {Event} e */
    const listener = (e) => { clearTimeout(timer); target.removeEventListener(type, listener); resolve(e); };
    const timer = setTimeout(() => { target.removeEventListener(type, listener); resolve(null); }, ms);
    target.addEventListener(type, listener);
  });
}

/**
 * Sets a free view (in no view tree, held by nobody else) as the zoom view. In its own function so
 * that nothing in the caller keeps the view alive.
 * @param {UIScrollView} scroller
 */
function zoomALooseView(scroller) {
  const loose = new UIView();
  loose.frame = new CGRect(0, 0, 10, 10);
  scroller.viewForZooming = loose;
  return scroller.viewForZooming === loose;
}

/** @param {import("../main.js").StepContext} ctx */
export async function stepScrollZoom(ctx) {
  const { assert } = ctx;
  console.log('--- 捏合缩放 ---');
  let host = ctx.vc;
  while (host.presentedViewController !== null) host = host.presentedViewController;
  const page = new UIViewController();
  page.view.backgroundColor = UIColor.systemBackgroundColor;
  page.modalPresentationStyle = 'fullScreen';
  const scroller = new UIScrollView();
  scroller.frame = new CGRect(0, 100, 300, 400);
  scroller.contentSize = new CGSize(300, 400);
  const content = new UIView();
  content.frame = new CGRect(0, 0, 300, 400);
  content.backgroundColor = UIColor.systemBlueColor;
  scroller.addSubview(content);
  page.view.addSubview(scroller);
  await host.presentViewController(page, { animated: false });

  // ---- viewForZooming ----
  assert('缩放视图：默认 null', scroller.viewForZooming, null);
  scroller.minimumZoomScale = 0.5;
  scroller.maximumZoomScale = 4;
  console.log('  · 实测：设了缩放范围、没有缩放视图时 pinchGestureRecognizer ' +
              (scroller.pinchGestureRecognizer === null ? '是 null' : '不是 null'));
  scroller.setZoomScale(2);
  assert('缩放视图：没有缩放视图时 setZoomScale(2) 不生效，zoomScale 还是 1', scroller.zoomScale, 1);
  assert('缩放视图：没有缩放视图时内容不变', sizeOf(content.frame), '300x400');

  scroller.viewForZooming = content;
  assert('缩放视图：写进去读得回来，是同一个对象', scroller.viewForZooming, content);
  console.log('  · 实测：有了缩放视图之后 pinchGestureRecognizer ' +
              (scroller.pinchGestureRecognizer === null ? '是 null' : '不是 null'));
  scroller.setZoomScale(2);
  assert('缩放视图：setZoomScale(2) 生效', scroller.zoomScale, 2);
  assert('缩放视图：缩放视图放大到两倍', sizeOf(content.frame), '600x800');
  assert('缩放视图：contentSize 跟着缩放视图变',
         scroller.contentSize.width + 'x' + scroller.contentSize.height, '600x800');
  scroller.setZoomScale(1);
  scroller.zoomToRect(new CGRect(0, 0, 120, 160));
  assert('缩放视图：zoomToRect 缩放到让矩形占满可视区', scroller.zoomScale, 2.5);
  scroller.zoomScale = 10;
  assert('缩放视图：写 zoomScale 超过最大值时限制在 maximumZoomScale', scroller.zoomScale, 4);
  scroller.setZoomScale(0.1);
  assert('缩放视图：setZoomScale 低于最小值时限制在 minimumZoomScale', scroller.zoomScale, 0.5);
  scroller.setZoomScale(1);

  class ZoomContent extends UIView {}
  const fancy = new ZoomContent();
  fancy.frame = new CGRect(0, 0, 100, 100);
  scroller.addSubview(fancy);
  scroller.viewForZooming = fancy;
  const readFancy = scroller.viewForZooming;
  assert('缩放视图：JS 子类的实例读回来还是它', readFancy === fancy && readFancy instanceof ZoomContent, true);
  scroller.setZoomScale(2);
  assert('缩放视图：换了缩放视图之后缩放的是新的那个',
         sizeOf(fancy.frame) + ' ' + sizeOf(content.frame), '200x200 300x400');
  scroller.setZoomScale(1);
  fancy.removeFromSuperview();
  scroller.viewForZooming = content;

  assert('缩放视图：写字符串抛 TypeError',
         thrown(() => { /** @type {any} */ (scroller).viewForZooming = 'content'; }),
         'TypeError: UIScrollView.viewForZooming needs a UIView or null, got "content"');
  assert('缩放视图：写不是视图的原生对象抛 TypeError',
         thrown(() => { /** @type {any} */ (scroller).viewForZooming = new UIViewController(); }),
         'TypeError: UIScrollView.viewForZooming needs a UIView or null, got UIViewController');
  assert('缩放视图：写错之后值不变', scroller.viewForZooming, content);
  scroller.viewForZooming = /** @type {any} */ (undefined);
  assert('缩放视图：写 undefined 等于写 null', scroller.viewForZooming, null);

  scroller.viewForZooming = content;
  scroller.setZoomScale(2);
  scroller.viewForZooming = null;
  assert('缩放视图：清空之后 zoomScale 读出 1', scroller.zoomScale, 1);
  assert('缩放视图：清空之后视图保持清空前的大小', sizeOf(content.frame), '600x800');
  scroller.setZoomScale(3);
  assert('缩放视图：清空之后 setZoomScale 不生效', sizeOf(content.frame), '600x800');
  scroller.viewForZooming = content;
  scroller.setZoomScale(1);
  assert('缩放视图：设回来之后 setZoomScale(1) 恢复原样', sizeOf(content.frame), '300x400');

  // A scroll view not yet on screen zooms too
  const offscreen = new UIScrollView();
  const picture = new UIView();
  picture.frame = new CGRect(0, 0, 300, 400);
  offscreen.addSubview(picture);
  offscreen.maximumZoomScale = 4;
  offscreen.setZoomScale(2);
  assert('缩放视图：不在屏幕上的滚动视图，没有缩放视图时不缩放', offscreen.zoomScale, 1);
  offscreen.viewForZooming = picture;
  offscreen.setZoomScale(2);
  assert('缩放视图：不在屏幕上的滚动视图也能缩放', offscreen.zoomScale + ' ' + picture.frame.width, '2 600');
  let offscreenZooms = 0;
  offscreen.addEventListener('zoom', () => { offscreenZooms += 1; });
  offscreen.setZoomScale(3);
  await sleep(100);
  console.log('  · 实测：不在屏幕上的滚动视图缩放时 zoom 派发了 ' + offscreenZooms + ' 次');

  // The scroll view doesn't hold the zoom view: normally it is a subview, held by the view tree.
  const holder = new UIScrollView();
  assert('缩放视图：设一个没人持有的视图，当下读得回来', zoomALooseView(holder), true);
  const ran = await collectGarbage();
  if (ran) {
    assert('缩放视图：滚动视图不持有缩放视图，没人持有时读出 null', holder.viewForZooming, null);
  } else {
    console.log('  ! 缩放视图：GC 没跑到，「滚动视图不持有缩放视图」这一条未验证');
  }

  // ---- Events ----
  /** @type {string[]} */
  const seen = [];
  /** @type {Event[]} */
  const events = [];
  /** @type {Record<string, number>} */
  const scaleAt = {};
  /** @type {UIView | null} */
  let viewAtBegin = null;
  /** @param {Event} e */
  const record = (e) => {
    seen.push(e.type);
    events.push(e);
    scaleAt[e.type] = scroller.zoomScale;
    if (e.type === 'zoombegin') viewAtBegin = scroller.viewForZooming;
  };
  for (const type of ['zoombegin', 'zoom', 'zoomend']) scroller.addEventListener(type, record);

  scroller.setZoomScale(2);
  assert('缩放事件：不当场派发', seen.join(','), '');
  await sleep(100);
  assert('缩放事件：不带动画的缩放只派发 zoom', seen.join(','), 'zoom');
  const first = events[0];
  assert('缩放事件：zoom 是普通的 Event', first !== undefined && first.constructor === Event, true);
  assert('缩放事件：target 是这个滚动视图', first !== undefined && first.target === scroller, true);
  assert('缩放事件：不能取消', first !== undefined && first.cancelable, false);
  assert('缩放事件：zoom 的回调里读到新的 zoomScale', scaleAt.zoom, 2);

  seen.length = 0;
  scroller.setZoomScale(1.5);
  scroller.setZoomScale(2.5);
  scroller.zoomScale = 3;
  await sleep(100);
  assert('缩放事件：同一轮里缩放三次只派发一个 zoom', seen.join(','), 'zoom');
  assert('缩放事件：合并后读到最后的 zoomScale', scaleAt.zoom, 3);

  seen.length = 0;
  events.length = 0;
  scroller.setZoomScale(1, { animated: true });
  const end = await next(scroller, 'zoomend', 3000);
  await sleep(0);
  assert('缩放事件：带动画依次派发 zoombegin、zoom、zoomend', seen.join(','), 'zoombegin,zoom,zoomend');
  assert('缩放事件：zoombegin 时 viewForZooming 是正在缩放的视图', viewAtBegin, content);
  assert('缩放事件：zoomend 的回调里 zoomScale 是终点', scaleAt.zoomend, 1);
  assert('缩放事件：zoomend 也是普通的 Event，不能取消',
         end !== null && end.constructor === Event && end.cancelable === false, true);

  seen.length = 0;
  scroller.zoomToRect(new CGRect(0, 0, 150, 200), { animated: true });
  await next(scroller, 'zoomend', 3000);
  await sleep(0);
  assert('缩放事件：zoomToRect 带动画也是 zoombegin、zoom、zoomend', seen.join(','), 'zoombegin,zoom,zoomend');
  assert('缩放事件：zoomToRect 停在让矩形占满可视区的比例', scroller.zoomScale, 2);

  seen.length = 0;
  scroller.viewForZooming = null;
  scroller.setZoomScale(3, { animated: true });
  await sleep(800);
  assert('缩放事件：没有缩放视图时不派发', seen.join(','), '');
  scroller.viewForZooming = content;
  scroller.setZoomScale(1);
  await sleep(100);

  // The zoom events and the scroll events share the delegate slot: either side coming or going
  // doesn't disturb the other
  let scrolls = 0;
  const onScroll = () => { scrolls += 1; };
  scroller.addEventListener('scroll', onScroll);
  scroller.contentSize = new CGSize(300, 2000);
  scroller.contentOffset = new CGPoint(0, 50);
  await sleep(100);
  assert('缩放事件：同时监听 scroll，scroll 照常派发', scrolls, 1);
  seen.length = 0;
  for (const type of ['zoombegin', 'zoom', 'zoomend']) scroller.removeEventListener(type, record);
  scroller.viewForZooming = null;
  scrolls = 0;
  scroller.contentOffset = new CGPoint(0, 80);
  await sleep(100);
  assert('缩放事件：缩放这边都摘掉之后，scroll 照常派发', scrolls, 1);
  scroller.removeEventListener('scroll', onScroll);
  scroller.contentOffset = new CGPoint(0, 0);
  scroller.contentSize = new CGSize(300, 400);

  scroller.viewForZooming = content;
  scroller.setZoomScale(2, { animated: true });
  await sleep(800);
  assert('缩放事件：摘掉监听器之后不再派发，缩放照常', seen.join(',') + ' ' + scroller.zoomScale, ' 2');
  scroller.setZoomScale(1);

  assert('缩放事件：不认识的名字当自定义事件', customEventWorks(scroller, 'zoomstart'), '收到一次');

  await host.dismissViewController({ animated: false });
}
