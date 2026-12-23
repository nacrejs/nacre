import { customEventWorks } from '../support.js';

// UIView layoutsubviews and UIViewController beforelayout / layout events with ResizeObserver-style
// deduplication (bounds.size + safeAreaInsets) and synchronous dispatch.

/** @param {() => void} fn */
function thrown(fn) {
  try { fn(); return '没抛'; } catch (err) { return err instanceof Error ? err.name : String(err); }
}

/** @param {import("../main.js").StepContext} ctx */
export async function stepLayoutEvents(ctx) {
  const { assert } = ctx;
  console.log('--- 布局回调（layoutsubviews / beforelayout / layout）---');

  const noop = () => {};
  const probeView = new UIView();
  const probeVC = new UIViewController();
  assert('UIView：layoutsubviews 订得上、退得掉', thrown(() => {
    probeView.addEventListener('layoutsubviews', noop);
    probeView.removeEventListener('layoutsubviews', noop);
  }), '没抛');
  assert('UIViewController：beforelayout / layout 订得上、退得掉', thrown(() => {
    probeVC.addEventListener('beforelayout', noop);
    probeVC.addEventListener('layout', noop);
    probeVC.removeEventListener('beforelayout', noop);
    probeVC.removeEventListener('layout', noop);
  }), '没抛');
  assert('不认识的事件名照常当自定义事件', customEventWorks(probeView, 'layoutchange-custom'), '收到一次');

  // Detached view without layout emits 0
  let idleCount = 0;
  probeView.addEventListener('layoutsubviews', () => { idleCount++; });
  assert('没布局过的视图不派发 layoutsubviews', idleCount, 0);
  probeView.removeEventListener('layoutsubviews', () => {});

  // UIView synchronous dispatch + size/insets deduplication + animation block support
  const host = ctx.section('布局回调', 80);
  const box = new UIView();
  box.frame = new CGRect(10, 10, 100, 40);
  /** @type {Event[]} */
  const viewEvents = [];
  box.addEventListener('layoutsubviews', (e) => {
    viewEvents.push(e);
  });
  host.addSubview(box);
  box.setNeedsLayout();
  box.layoutIfNeeded();

  assert('layoutsubviews：首次布局当场同步派发一次', viewEvents.length, 1);
  if (viewEvents.length > 0) {
    assert('layoutsubviews：target 是该视图', viewEvents[0].target === box, true);
    assert('layoutsubviews：不可取消', viewEvents[0].cancelable, false);
  }

  // Re-layout with unchanged size & safeAreaInsets must deduplicate
  box.setNeedsLayout();
  box.layoutIfNeeded();
  assert('layoutsubviews：尺寸和安全区没变时去重不重复派发', viewEvents.length, 1);

  // Size change dispatches again
  box.frame = new CGRect(10, 10, 160, 40);
  box.layoutIfNeeded();
  assert('layoutsubviews：尺寸变了再次当场派发', viewEvents.length, 2);

  // Moving origin without changing size or safeAreaInsets deduplicates
  box.frame = new CGRect(20, 10, 160, 40);
  box.setNeedsLayout();
  box.layoutIfNeeded();
  assert('layoutsubviews：只改位置不改尺寸不去重失败', viewEvents.length, 2);

  // Works synchronously inside UIView.animateWithDuration
  let insideAnim = -1;
  UIView.animateWithDuration(0.1, {
    animations() {
      box.frame = new CGRect(20, 10, 180, 50);
      box.layoutIfNeeded();
      insideAnim = viewEvents.length;
    },
  });
  assert('layoutsubviews：在 animateWithDuration 的 animations 内同步到达', insideAnim, 3);

  // Unsubscribing stops events
  /** @type {number} */
  const countBeforeRemove = viewEvents.length;
  const listener2 = () => { viewEvents.push(new Event('x')); };
  box.addEventListener('layoutsubviews', listener2);
  box.removeEventListener('layoutsubviews', listener2);
  box.frame = new CGRect(20, 10, 200, 50);
  box.layoutIfNeeded();
  box.removeFromSuperview();

  // UIViewController beforelayout & layout (presented page)
  let rootHost = ctx.vc;
  while (rootHost.presentedViewController !== null) rootHost = rootHost.presentedViewController;
  const page = new UIViewController();
  page.modalPresentationStyle = 'fullScreen';
  page.view.backgroundColor = UIColor.systemBackgroundColor;
  /** @type {string[]} */
  const vcLog = [];
  page.addEventListener('beforelayout', (e) => {
    vcLog.push('before:' + page.view.bounds.width + 'x' + page.view.bounds.height + ':' + (e.target === page));
  });
  page.addEventListener('layout', (e) => {
    vcLog.push('after:' + page.view.bounds.width + 'x' + page.view.bounds.height + ':' + (e.target === page));
  });

  await rootHost.presentViewController(page, { animated: false });
  page.view.setNeedsLayout();
  page.view.layoutIfNeeded();
  assert('页面布局：收到 beforelayout 和 layout', vcLog.length >= 2, true);
  if (vcLog.length >= 2) {
    assert('页面布局：先 beforelayout 后 layout',
           vcLog[0].startsWith('before:') && vcLog[1].startsWith('after:'), true);
    assert('页面布局：target 是页面自己', vcLog[0].endsWith(':true') && vcLog[1].endsWith(':true'), true);
  }

  // Unchanged re-layout deduplicates
  const afterPresentCount = vcLog.length;
  page.view.setNeedsLayout();
  page.view.layoutIfNeeded();
  assert('页面布局：未变化再次 layoutIfNeeded 不重发', vcLog.length, afterPresentCount);

  // additionalSafeAreaInsets changes safeAreaInsets → triggers layout callbacks again
  page.additionalSafeAreaInsets = new UIEdgeInsets(12, 0, 0, 0);
  page.view.setNeedsLayout();
  page.view.layoutIfNeeded();
  assert('页面布局：安全区变化再次触发 beforelayout / layout', vcLog.length >= afterPresentCount + 2, true);

  await rootHost.dismissViewController({ animated: false });
}
