// Hidden navigation bar keeping interactive pop + system gesture beforebegin / simultaneous proxy.

/** @param {() => void} fn */
function thrown(fn) {
  try { fn(); return '没抛'; } catch (err) { return err instanceof Error ? err.name : String(err); }
}

/** @param {import("../main.js").StepContext} ctx */
export async function stepNavPopGesture(ctx) {
  const { assert } = ctx;
  console.log('--- 藏导航条保留右滑返回与系统手势代理 ---');

  const example = application.nativeModules.get('example');
  if (example === null) {
    assert('导航返回手势：示例模块在', false, true);
    return;
  }

  let host = ctx.vc;
  while (host.presentedViewController !== null) host = host.presentedViewController;

  const rootPage = new UIViewController();
  rootPage.view.backgroundColor = UIColor.systemBackgroundColor;
  const nav = new UINavigationController(rootPage);
  nav.modalPresentationStyle = 'fullScreen';
  nav.view.tag = 7201;

  assert('keepsInteractivePopGestureWhenBarHidden 默认 false',
         nav.keepsInteractivePopGestureWhenBarHidden, false);
  nav.keepsInteractivePopGestureWhenBarHidden = /** @type {any} */ (1);
  assert('keepsInteractivePopGestureWhenBarHidden 写 1 读回 true',
         nav.keepsInteractivePopGestureWhenBarHidden, true);
  nav.keepsInteractivePopGestureWhenBarHidden = false;
  assert('keepsInteractivePopGestureWhenBarHidden 写回 false',
         nav.keepsInteractivePopGestureWhenBarHidden, false);

  await host.presentViewController(nav, { animated: false });
  const pop = nav.interactivePopGestureRecognizer;
  const contentPop = nav.interactiveContentPopGestureRecognizer;
  assert('interactivePopGestureRecognizer 存在', pop !== null, true);

  const askPop = (/** @type {number | null} */ secondTag) => {
    const idx = pop === null ? 0 : nav.view.gestureRecognizers.indexOf(pop);
    return /** @type {{ shouldBegin: boolean, simultaneous: boolean | null } | null} */ (
      example.call('simulateGestureAsk', [7201, idx], secondTag));
  };

  // Wait for presentation transition coordinator to clear
  await new Promise((r) => setTimeout(r, 150));

  // 1. At root VC (stack length 1): must NOT begin even with keepsInteractivePopGestureWhenBarHidden = true
  nav.setNavigationBarHidden(true, { animated: false });
  nav.keepsInteractivePopGestureWhenBarHidden = true;
  let ans = askPop(null);
  assert('根页面且藏导航条：keeps 为 true 也不允许开始右滑返回',
         ans !== null && ans.shouldBegin, false);

  // 2. Push second page with hidden nav bar. Verify keeps=false blocks before beforebegin fires,
  //    keeps=true allows pop, and toggling keeps back to false blocks again.
  const detail = new UIViewController();
  detail.view.backgroundColor = UIColor.secondarySystemBackgroundColor;
  nav.pushViewController(detail, { animated: false });
  await new Promise((r) => setTimeout(r, 150));

  let passThroughCount = 0;
  const passThrough = () => { passThroughCount++; };
  if (pop !== null) pop.addEventListener('beforebegin', passThrough);

  nav.keepsInteractivePopGestureWhenBarHidden = false;
  ans = askPop(null);
  assert('二级页藏导航条、keeps = false：禁止右滑返回且不触发 beforebegin',
         ans !== null && !ans.shouldBegin && passThroughCount === 0, true);

  nav.keepsInteractivePopGestureWhenBarHidden = true;
  ans = askPop(null);
  assert('二级页藏导航条、keeps = true：允许开始右滑返回',
         ans !== null && ans.shouldBegin && passThroughCount === 1, true);

  nav.keepsInteractivePopGestureWhenBarHidden = false;
  ans = askPop(null);
  assert('二级页藏导航条、写回 keeps = false：再次禁止右滑返回',
         ans !== null && !ans.shouldBegin && passThroughCount === 1, true);

  if (pop !== null) pop.removeEventListener('beforebegin', passThrough);
  nav.keepsInteractivePopGestureWhenBarHidden = true;
  ans = askPop(null);
  assert('二级页藏导航条、摘掉 beforebegin 且 keeps = true：仍允许右滑返回',
         ans !== null && ans.shouldBegin, true);

  if (contentPop != null && nav.view.gestureRecognizers.includes(contentPop)) {
    const idx = nav.view.gestureRecognizers.indexOf(contentPop);
    const contentAns = /** @type {{ shouldBegin: boolean } | null} */ (
      example.call('simulateGestureAsk', [7201, idx], null));
    assert('二级页藏导航条、keeps = true：contentPop 也允许开始',
           contentAns !== null && contentAns.shouldBegin, true);
  }

  // 3. System gesture beforebegin listener on interactivePopGestureRecognizer
  if (pop !== null) {
    /** @type {UIGestureRecognizerEvent | null} */
    let seen = null;
    let block = false;
    /** @param {Event} e */
    const onBegin = (e) => {
      seen = /** @type {UIGestureRecognizerEvent} */ (e);
      if (block) e.preventDefault();
    };
    assert('系统返回手势监听 beforebegin 不抛错', thrown(() => pop.addEventListener('beforebegin', onBegin)), '没抛');
    ans = askPop(null);
    const beginEvent = /** @type {UIGestureRecognizerEvent | null} */ (seen);
    assert('系统返回手势 beforebegin：未阻止则照常允许', ans !== null && ans.shouldBegin, true);
    assert('系统返回手势 beforebegin：收到事件且 target 为识别器',
           beginEvent !== null && beginEvent.target === pop && beginEvent.cancelable, true);

    block = true;
    ans = askPop(null);
    assert('系统返回手势 beforebegin：preventDefault 拦截本次手势', ans !== null && ans.shouldBegin, false);

    pop.removeEventListener('beforebegin', onBegin);
    ans = askPop(null);
    assert('系统返回手势摘掉 beforebegin 后恢复允许', ans !== null && ans.shouldBegin, true);

    // 4. recognizesSimultaneouslyWith on interactivePopGestureRecognizer
    const customBox = new UIView();
    customBox.tag = 7202;
    const myPan = new UIPanGestureRecognizer();
    customBox.addGestureRecognizer(myPan);
    detail.view.addSubview(customBox);

    assert('系统返回手势写 recognizesSimultaneouslyWith 不抛错',
           thrown(() => { pop.recognizesSimultaneouslyWith = [myPan]; }), '没抛');
    ans = askPop(7202);
    assert('系统返回手势与指定手势可同时识别', ans !== null && ans.simultaneous, true);
    pop.recognizesSimultaneouslyWith = [];
    ans = askPop(7202);
    assert('系统返回手势清空 recognizesSimultaneouslyWith 后不再同时识别',
           ans !== null && ans.simultaneous, false);
  }

  // 5. ScrollView's built-in pan must still refuse delegate takeover
  const scroller = new UIScrollView();
  const scrollPan = scroller.panGestureRecognizer;
  if (scrollPan !== null) {
    assert('滚动视图内置拖动仍拒接 beforebegin',
           thrown(() => scrollPan.addEventListener('beforebegin', () => {})), 'TypeError');
    assert('滚动视图内置拖动仍拒接 recognizesSimultaneouslyWith',
           thrown(() => { scrollPan.recognizesSimultaneouslyWith = [/** @type {any} */ (pop)]; }), 'TypeError');
  }

  await host.dismissViewController({ animated: false });
}
