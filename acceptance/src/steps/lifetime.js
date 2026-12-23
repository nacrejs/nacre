// Object lifetimes: the kinds without a parent object, who holds them and when they're released.

import { collectGarbage } from '../support.js';

/**
 * @param {import("../main.js").StepContext} ctx
 * @returns {Promise<void>} resolves when all of this step's checks have run
 */
export function stepLifetime(ctx) {
  const { assert } = ctx;
  // ===== The three kinds without a parent object =====
  //
  // Views, gestures and pages all hang under some parent object, reachable from application all the
  // way down. The three kinds below have no parent object, yet the system keeps them alive and
  // sends them events:
  //
  //   CADisplayLink   held by the run loop once added to it, until invalidate
  //   WebSocket       held by the system's network session until the connection closes
  //   singletons      generalPasteboard, mainRunLoop: held by the system forever
  //
  // The JS side needs a matching ownership edge so the wrappers aren't collected and rebuilt while
  // these are alive.
  // **None of these get listeners, on purpose**: an object with listeners has another path that
  // keeps it alive, which would hide whether these edges are hooked up.
  const orphans = (async () => {
    /** @param {number} ms */
    const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
    /** @type {Set<string>} */
    const collected = new Set();
    const registry = new FinalizationRegistry((/** @type {string} */ name) => { collected.add(name); });
    // Fetched fresh every time, never stored in a local variable: storing it means holding it
    // ourselves, and then "the singleton's wrapper is still the original" would prove nothing
    const main = () => NSRunLoop.mainRunLoop;

    try {
      /** @type {any} */ (UIPasteboard.generalPasteboard).probe = '挂在剪贴板包装上';
      /** @type {any} */ (NSRunLoop.mainRunLoop).probe = '挂在 run loop 包装上';

      // Control: created but not added to a run loop, held by nobody
      (() => { registry.register(new CADisplayLink(), 'idle link'); })();
      // Drop the reference after adding it to the run loop
      const running = (() => {
        const link = new CADisplayLink();
        registry.register(link, 'running link');
        link.addToRunLoop(main(), { forMode: 'common' });
        return new WeakRef(link);
      })();
      // Added in two modes, then removed one at a time
      const twoModes = (() => {
        const link = new CADisplayLink();
        registry.register(link, 'two-mode link');
        link.addToRunLoop(main(), { forMode: 'default' });
        link.addToRunLoop(main(), { forMode: 'tracking' });
        return new WeakRef(link);
      })();
      // An open connection, with no listeners and no references
      const socket = (() => {
        const ws = new WebSocket('wss://echo.websocket.org');
        registry.register(ws, 'open socket');
        return new WeakRef(ws);
      })();
      // It only counts if it really connects. The public echo service rejects some handshakes
      // (measured: in the same run another one connected and this one got a bad response); a
      // rejected connection closes itself and is collected, which is correct. Polling here would
      // hold on to it, so clear it right after each check
      let socketOpened = false;
      for (let i = 0; i < 80; i++) {
        let peek = socket.deref();
        const state = peek === undefined ? WebSocket.CLOSED : peek.readyState;
        peek = undefined;
        if (state === WebSocket.OPEN) { socketOpened = true; break; }
        if (state === WebSocket.CLOSED) break;
        await sleep(100);
      }
      const reachable = socketOpened;

      const ranOnce = await collectGarbage();
      console.log('--- 生命周期：没有父对象的三类 ---');
      if (!ranOnce) {
        console.log('  ! 对照组没被回收，GC 没跑到，这一组未验证');
        return;
      }
      assert('对照：没进 run loop 的 display link 被回收', collected.has('idle link'), true);
      assert('在 run loop 上的 display link 没被回收', collected.has('running link'), false);
      assert('在两个模式上的 display link 没被回收', collected.has('two-mode link'), false);
      assert('单例 generalPasteboard：GC 后还是原来那个包装',
             /** @type {any} */ (UIPasteboard.generalPasteboard).probe, '挂在剪贴板包装上');
      assert('单例 mainRunLoop：GC 后还是原来那个包装',
             /** @type {any} */ (NSRunLoop.mainRunLoop).probe, '挂在 run loop 包装上');
      if (reachable) {
        assert('打开着的 WebSocket 没被回收', collected.has('open socket'), false);
      } else {
        console.log('  ! 被测的连接没连上（公开的 echo 服务拒了这次握手），' +
                    '「打开着的 WebSocket」这两条未验证');
      }

      // --- Release: after invalidating, removing and closing, they must be collectable ---
      //
      // The WeakRef is deref'd only here, once, and the local variable is cleared right after:
      // holding it would pin the object ourselves
      let link = running.deref();
      if (link !== undefined) link.invalidate();
      link = undefined;

      let both = twoModes.deref();
      if (both !== undefined) both.removeFromRunLoop(main(), { forMode: 'default' });
      both = undefined;
      await collectGarbage();
      assert('两个模式摘掉一个：还在另一个上，没被回收', collected.has('two-mode link'), false);
      both = twoModes.deref();
      if (both !== undefined) both.removeFromRunLoop(main(), { forMode: 'tracking' });
      both = undefined;

      let ws = socket.deref();
      if (ws !== undefined) {
        ws.close();
        for (let i = 0; i < 50 && ws.readyState !== WebSocket.CLOSED; i++) await sleep(100);
      }
      ws = undefined;

      const ranTwice = await collectGarbage();
      if (!ranTwice) {
        console.log('  ! 第二轮 GC 没跑到，「放开」这几条未验证');
        return;
      }
      assert('invalidate 之后的 display link 被回收', collected.has('running link'), true);
      assert('两个模式都摘掉之后被回收', collected.has('two-mode link'), true);
      if (reachable) {
        assert('关闭之后的 WebSocket 被回收', collected.has('open socket'), true);
      }
    } catch (err) {
      console.log('  ✗ 「生命周期」用例整体出错:', err && /** @type {Error} */ (err).message);
    } finally {
      console.log('--- 生命周期：以上断言跑完 ---');
    }
  })();

  // ===== Adding listeners doesn't change an object's lifetime =====
  //
  // The old approach: once an object got a listener it went into a global strong-reference set, and
  // only came out after all its listeners were removed. So a button taken off the screen, or a
  // button on a page popped off the navigation stack, if it had listeners that nobody removed one
  // by one, was never collected, along with everything its callbacks captured.
  //
  // Now whether an object lives depends on one thing only: whether it's reachable from application.
  // On the tree it's alive, and so are its listeners; off the tree and held by nobody in JS, it's
  // collected. Same as the Web.
  const listenerHost = ctx.section('生命周期（点右边的按钮，先点返回、再把卡片拖走）', 44);

  // ===== The system changing ownership by itself (needs real touches) =====
  //
  // The user tapping the navigation bar's back button, or dragging a modal page down, acts on UIKit
  // directly with a finger; JS calls no method. The runtime must notice these two things itself and
  // release the "navigation stack holds the page" and "presenter holds the presented page" edges in
  // time, or the departing page stays held.
  //
  // The probe has **no listeners at all**, so the JS side gets no notification and can only force
  // GC periodically and look at the result. With a listener (say, a router reading the stack on
  // show), that read would fix the edge, and we couldn't tell whether the runtime kept up on its
  // own.
  /**
   * @param {string} title
   * @param {string} text
   */
  const plainPage = (title, text) => {
    const page = new UIViewController();
    page.title = title;
    page.view.backgroundColor = UIColor.systemBackgroundColor;
    const label = new UILabel();
    label.text = text;
    label.numberOfLines = 0;
    label.textAlignment = 'center';
    label.frame = new CGRect(24, 120, 320, 120);
    page.view.addSubview(label);
    return page;
  };
  const openProbe = UIButton.buttonWithType('system');
  openProbe.setTitle('系统返回 / 拖走探针 ↑', { forState: ['normal'] });
  openProbe.backgroundColor = UIColor.systemTealColor;
  openProbe.setTitleColor(UIColor.whiteColor, { forState: ['normal'] });
  openProbe.layer.cornerRadius = 10;
  openProbe.frame = new CGRect(76, 0, 220, 44);
  listenerHost.addSubview(openProbe);
  openProbe.addEventListener('click', () => {
    /** @type {Set<string>} */
    const alive = new Set();
    // Each line carries "seconds since the pop". Only if the second page is collected a few seconds
    // apart from the other two does it show that tapping back released the second page by itself;
    // all three in the same second means only the card was dragged away
    const openedAt = performance.now();
    const probeRegistry = new FinalizationRegistry((/** @type {string} */ label) => {
      alive.delete(label);
      console.log('  ✓ 真实触摸：' + label + '被回收了（弹出后第 ' +
                  Math.round((performance.now() - openedAt) / 1000) + ' 秒）');
    });
    // No references kept after creation: from then on they're held only by native's and the
    // runtime's ownership edges
    (() => {
      const first = plainPage('第一页', '第 2 步：等十秒左右，\n再把这张卡片向下拖走');
      const second = plainPage('第二页', '第 1 步：点左上角的「第一页」返回');
      const sheetNav = new UINavigationController(first);
      sheetNav.pushViewController(second, { animated: false });
      sheetNav.modalPresentationStyle = 'pageSheet';
      /** @type {[object, string][]} */
      const tracked = [
        [second, '被系统返回弹出的第二页'],
        [first, '被拖走的导航控制器里的第一页'],
        [sheetNav, '被拖走的导航控制器'],
      ];
      for (const [target, label] of tracked) {
        alive.add(label);
        probeRegistry.register(target, label);
      }
      ctx.vc.presentViewController(sheetNav, { animated: true });
    })();
    console.log('  探针已弹出：先点返回，等日志里出现「第二页被回收了」，再把卡片拖走');
    let rounds = 0;
    const watch = async () => {
      await collectGarbage(4000);
      rounds++;
      if (alive.size === 0) {
        console.log('  ✓ 真实触摸：探针的三个对象都被回收了，系统返回和拖走之后持有边都放开了');
        return;
      }
      if (rounds >= 18) {
        console.log('  ✗ 真实触摸：90 秒了还没被回收：' + [...alive].join('、'));
        return;
      }
      setTimeout(watch, 1500);
    };
    setTimeout(watch, 3000);
  });
  const listeners = (async () => {
    /** @param {number} ms */
    const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
    /** @type {Set<string>} */
    const collected = new Set();
    const registry = new FinalizationRegistry((/** @type {string} */ name) => { collected.add(name); });
    const noop = () => {};

    try {
      // --- On the tree: drop the JS references; the listeners must still be there ---
      let taps = 0;
      (() => {
        const control = new UIControl();
        control.frame = new CGRect(16, 0, 44, 44);
        control.addEventListener('touchupinside', () => { taps++; });
        listenerHost.addSubview(control);
        registry.register(control, 'attached control');
      })();

      // --- Off the tree, held by nobody: must be collected even with listeners ---
      /** @type {[string, () => EventTarget, string][]} */
      const loose = [
        ['游离的 UIControl', () => new UIControl(), 'touchupinside'],
        ['游离的 UIScrollView', () => new UIScrollView(), 'scroll'],
        ['游离的手势识别器', () => new UITapGestureRecognizer(), 'ended'],
        ['游离的 UIViewController', () => new UIViewController(), 'dismiss'],
        ['游离的 UINavigationController', () => new UINavigationController(), 'show'],
        ['游离的 UIBarButtonItem', () => new UIBarButtonItem({ title: 'x' }), 'click'],
        ['没加进图层的动画', () => new CABasicAnimation(), 'stop'],
        ['没进 run loop 的 display link', () => new CADisplayLink(), 'tick'],
      ];
      for (const [label, make, type] of loose) {
        (() => {
          const target = make();
          target.addEventListener(type, noop);
          registry.register(target, label);
        })();
      }
      // The callback captures the object itself: the most common pattern. A cycle in JS doesn't
      // prevent collection
      (() => {
        const control = new UIControl();
        control.addEventListener('touchdown', () => { control.isEnabled = false; });
        registry.register(control, '回调捕获着自己的 UIControl');
      })();
      // Added, then removed
      (() => {
        const control = new UIControl();
        control.addEventListener('touchdown', noop);
        listenerHost.addSubview(control);
        control.removeFromSuperview();
        registry.register(control, '摘下来的 UIControl');
      })();
      // An already invalidated display link whose listener wasn't removed
      (() => {
        const link = new CADisplayLink();
        link.addEventListener('tick', noop);
        link.addToRunLoop(NSRunLoop.mainRunLoop, { forMode: 'common' });
        link.invalidate();
        registry.register(link, '失效之后的 display link（监听器没移）');
      })();

      const ran = await collectGarbage();
      console.log('--- 生命周期：加监听器不改变对象的寿命 ---');
      if (!ran) {
        console.log('  ! 对照组没被回收，GC 没跑到，这一组未验证');
        return;
      }
      for (const [label] of loose) assert(label + '：被回收', collected.has(label), true);
      assert('回调捕获着自己的 UIControl：被回收', collected.has('回调捕获着自己的 UIControl'), true);
      assert('摘下来的 UIControl：被回收', collected.has('摘下来的 UIControl'), true);
      assert('失效之后的 display link（监听器没移）：被回收',
             collected.has('失效之后的 display link（监听器没移）'), true);

      assert('在树上的 UIControl：没被回收', collected.has('attached control'), false);
      // Fetch it back from its parent view and go through a real native dispatch
      // Find it by type, not by position: the same section also has the probe's button. Measured:
      // sending touchupinside to a UIButton also triggers its click, so finding the wrong one would
      // pop the probe up
      const again = /** @type {UIControl | undefined} */ (
        listenerHost.subviews.find((v) => v instanceof UIControl && !(v instanceof UIButton)));
      if (again === undefined) {
        console.log('  ✗ 在树上的 UIControl 从父视图里找不回来了');
        return;
      }
      again.sendActionsForControlEvents(['touchupinside']);
      await sleep(300);
      assert('在树上的 UIControl：GC 之后监听器还在，事件照常到', taps, 1);

      // --- Pages still on the stack must not be collected ---
      //
      // The same structure as the probe above (a navigation controller in a card, two pages, no
      // listeners at all), but this one isn't touched: the pages are still on screen, and all three
      // objects must stay alive. This is the baseline for the real-touch check: "the second page is
      // collected after tapping back" only means something if "without tapping it isn't collected"
      // holds.
      await sleep(3000);   // stay out of the way of the modal step's own presentation
      await (() => {
        const first = plainPage('自动断言', '这张卡片会自己关掉');
        const second = plainPage('自动断言', '这张卡片会自己关掉');
        const stack = new UINavigationController(first);
        stack.pushViewController(second, { animated: false });
        stack.modalPresentationStyle = 'pageSheet';
        registry.register(second, '栈顶的页面');
        registry.register(first, '栈底的页面');
        registry.register(stack, '被呈现的导航控制器');
        return ctx.vc.presentViewController(stack, { animated: false });
      })();
      await sleep(800);    // wait for didShow to pass: it rebuilds the ownership edges from the native stack
      if (!(await collectGarbage())) {
        console.log('  ! GC 没跑到，「还在栈里的页面」这一组未验证');
        return;
      }
      assert('还在屏幕上：栈顶的页面没被回收', collected.has('栈顶的页面'), false);
      assert('还在屏幕上：栈底的页面没被回收', collected.has('栈底的页面'), false);
      assert('还在屏幕上：被呈现的导航控制器没被回收', collected.has('被呈现的导航控制器'), false);
      await ctx.vc.dismissViewController({ animated: false });
      if (!(await collectGarbage())) {
        console.log('  ! GC 没跑到，「关掉之后被回收」这一组未验证');
        return;
      }
      assert('程序关掉之后：栈顶的页面被回收', collected.has('栈顶的页面'), true);
      assert('程序关掉之后：栈底的页面被回收', collected.has('栈底的页面'), true);
      assert('程序关掉之后：被呈现的导航控制器被回收', collected.has('被呈现的导航控制器'), true);
    } catch (err) {
      console.log('  ✗ 「监听器不改变寿命」用例整体出错:', err && /** @type {Error} */ (err).message);
    } finally {
      console.log('--- 生命周期：监听器这一组跑完 ---');
    }
  })();

  // ===== Mid-transition, a popped page must not be collected =====
  //
  // When a page is popped, UIKit removes it from viewControllers right at the start, but the
  // transition isn't over: the page is still moving on screen and its disappear hasn't come yet; a
  // swipe back can also be canceled, putting the page back on the stack. If the stack was read
  // during this time, the runtime used to rebuild that whole layer of edges from the stack, the
  // page was held by nobody, and once GC came the wrapper was collected and its listeners went with
  // it (hit on a real device while swiping back and reading the stack depth).
  //
  // JS can't trigger a swipe back. Here an animated programmatic pop creates the same situation:
  // pop, read the stack, and while the transition is still running, have the example module send a
  // system memory warning. On a memory warning the runtime has V8 collect once, synchronously after
  // the memorywarning listeners (see memory-pressure.js), so the collection is sure to land
  // mid-transition instead of depending on allocation pressure and luck. The swipe-cancel branch
  // needs real touches; see the probe below.
  //
  // The structure is the same as "pages still on the stack" above: a navigation controller in a
  // card, two pages. Both are presented modally from the root page, so this runs after that group
  // and the two presentations don't collide
  const transitHost = ctx.section('生命周期：左滑返回取消（点右边的按钮，要真实触摸）', 44);
  const transit = listeners.then(async () => {
    /** @param {number} ms */
    const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
    /** @type {Set<string>} */
    const collected = new Set();
    const registry = new FinalizationRegistry((/** @type {string} */ name) => { collected.add(name); });
    // Which events the popped page received. The listeners don't capture the page; they only record
    // here
    /** @type {string[]} */
    const seen = [];
    // How many times the navigation controller dispatched show after the pop: that only happens at
    // the end of the transition, so it tells whether the memory warning landed mid-transition (not
    // judged by the popped page's disappear: if its wrapper were collected, that listener itself
    // would be gone, which would also look like "hasn't come yet")
    let shownAfterPop = 0;
    let popping = false;
    // The value of shownAfterPop at the moment the memory warning came. -1 means it hasn't come
    let shownAtWarning = -1;
    const onWarning = () => { shownAtWarning = shownAfterPop; };
    const example = application.nativeModules.get('example');
    let presented = false;
    try {
      if (example === null) {
        console.log('  ! 没有示例模块，发不了内存警告，「转场半路上的页面」这一组未验证');
        return;
      }
      // No reference to the second page is kept after creation: from then on only the navigation
      // stack's edge holds it
      const stackNav = (() => {
        const first = plainPage('自动断言', '这张卡片会自己关掉');
        const second = plainPage('自动断言', '这张卡片会自己关掉');
        second.addEventListener('disappear', () => { seen.push('disappear'); });
        registry.register(second, '被弹出的页面');
        const nav = new UINavigationController(first);
        nav.pushViewController(second, { animated: false });
        nav.modalPresentationStyle = 'pageSheet';
        nav.addEventListener('show', () => { if (popping) shownAfterPop++; });
        return nav;
      })();
      await ctx.vc.presentViewController(stackNav, { animated: false });
      presented = true;
      await sleep(800);   // wait for the pop's appear and show to pass
      application.addEventListener('memorywarning', onWarning);
      popping = true;
      stackNav.popViewController({ animated: true });
      // This read is the one that caused the problem: the page is already gone from the stack
      assert('转场半路上：栈里已经只剩一页', stackNav.viewControllers.length, 1);
      example.call('simulateMemoryWarning');
      for (let i = 0; i < 30 && (shownAtWarning < 0 || shownAfterPop === 0); i++) await sleep(100);
      await sleep(300);   // disappear and show are sent in the same turn; wait until both are dispatched
      console.log('--- 生命周期：转场半路上的页面 ---');
      if (shownAtWarning !== 0) {
        console.log('  ! 内存警告' + (shownAtWarning < 0 ? '没来' : '来的时候转场已经结束了') +
                    '，「转场半路上的页面」这一组未验证');
        return;
      }
      assert('转场结束：导航控制器派发了 show', shownAfterPop, 1);
      assert('转场半路上回收过一次：被弹出的页面照样收到 disappear（包装还是原来那个）',
             seen.includes('disappear'), true);
      if (!(await collectGarbage())) {
        console.log('  ! GC 没跑到，「转场结束之后被回收」这一条未验证');
        return;
      }
      assert('转场结束之后：被弹出的页面被回收', collected.has('被弹出的页面'), true);
    } catch (err) {
      console.log('  ✗ 「转场半路上的页面」用例整体出错:', err && /** @type {Error} */ (err).message);
    } finally {
      application.removeEventListener('memorywarning', onWarning);
      if (presented) await ctx.vc.dismissViewController({ animated: false });
    }
  });

  // Canceling a swipe back (needs real touches). The same problem as above, except that the page
  // goes back on the stack when the transition ends: it must still be the original wrapper, with
  // its data and listeners intact.
  //
  // The second page gets a marker and four appear/disappear listeners; the stack is read once as
  // soon as the back gesture starts (that read is what reproduced it), then GC is forced. Hold the
  // finger down until GC finishes, then swipe back and let go, and look at the log. No
  // FinalizationRegistry watches the second page: if the back really completed (not canceled) or
  // the card was closed, collecting it is correct, and that log line would be a false alarm
  const openCancelProbe = UIButton.buttonWithType('system');
  openCancelProbe.setTitle('左滑取消探针 ↑', { forState: ['normal'] });
  openCancelProbe.backgroundColor = UIColor.systemIndigoColor;
  openCancelProbe.setTitleColor(UIColor.whiteColor, { forState: ['normal'] });
  openCancelProbe.layer.cornerRadius = 10;
  openCancelProbe.frame = new CGRect(76, 0, 220, 44);
  transitHost.addSubview(openCancelProbe);
  openCancelProbe.addEventListener('click', () => {
    const sheetNav = (() => {
      const first = plainPage('第一页', '取消之后不该停在这一页');
      const second = plainPage('第二页', '从左边缘往右划到一半，按住不放，\n' +
                               '数到 6，再划回去松手（取消返回）');
      /** @type {any} */ (second).probeTag = '原来那个包装';
      for (const type of /** @type {const} */ (['beforeappear', 'appear', 'beforedisappear', 'disappear'])) {
        second.addEventListener(type, () => { console.log('  第二页收到 ' + type); });
      }
      const nav = new UINavigationController(first);
      nav.pushViewController(second, { animated: false });
      nav.modalPresentationStyle = 'pageSheet';
      // What the navigation controller dispatches when the back is canceled. Only the page's title
      // is printed: a listener capturing the second page would hold it ourselves, and we couldn't
      // tell whether the runtime holds it
      for (const type of /** @type {const} */ (['beforeshow', 'show'])) {
        nav.addEventListener(type, (e) => {
          console.log('  导航控制器派发 ' + type + '：' + (e.viewController?.title ?? 'null'));
        });
      }
      return nav;
    })();
    // The navigation controller dispatches beforeshow (to show the first page) as soon as back
    // starts. Read the stack and force GC here, not in the back gesture's began: since iOS 26 a
    // right swipe in the middle of the content also goes back, through a different gesture, and
    // beforeshow comes in both cases
    let popping = false;
    sheetNav.addEventListener('beforeshow', (e) => {
      if (popping || !e.viewController || e.viewController.title !== '第一页') return;
      popping = true;
      console.log('  返回开始，栈里现在 ' + sheetNav.viewControllers.length + ' 页；开始逼 GC');
      void collectGarbage(4000).then((ran) => {
        console.log(ran ? '  GC 跑完了，可以划回去松手' : '  ! GC 没跑到，这一次不算数，再试一次');
      });
    });
    // show is dispatched when back ends (completed or canceled); which page it shows tells which of
    // the two
    sheetNav.addEventListener('show', (e) => {
      if (!popping) return;
      popping = false;
      if (!e.viewController || e.viewController.title !== '第二页') {
        console.log('  ! 返回没有取消（显示的是 ' + (e.viewController ? e.viewController.title : null) + '），关掉卡片再试一次');
        return;
      }
      setTimeout(() => {
        const top = sheetNav.topViewController;
        console.log('  取消之后栈里 ' + sheetNav.viewControllers.length + ' 页');
        console.log(top !== null && /** @type {any} */ (top).probeTag === '原来那个包装'
          ? '  ✓ 真实触摸：取消返回之后，第二页还是原来那个包装'
          : '  ✗ 真实触摸：取消返回之后，第二页的包装是新建的，挂的数据没了');
      }, 300);
    });
    ctx.vc.presentViewController(sheetNav, { animated: true });
    console.log('  左滑取消探针已弹出：照第二页上写的做');
  });

  // Each of these parts waits several seconds (with idle waits in between), and they're all GC
  // checks. Hand them back so the later steps that occupy the main thread queue up behind them
  return Promise.allSettled([orphans, listeners, transit]).then(() => {});
}
