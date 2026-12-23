import { iosMajor } from '../support.js';

// A page's override points: orientation and the status bar; the scene's geometry and rotation.
// (Appear and disappear have long existed, in appearance.js)
//
// The native layer pre-builds a subclass for each of three page classes, exposing the few things
// UIKit only offers through overriding: orientation and the status bar are writable properties
// (when the system asks, the runtime answers for the page).
// On the scene there are effectiveGeometry, requestGeometryUpdateWithPreferences and
// geometrychange, dispatched synchronously (measured: it fires inside the rotation animation, and
// layout changes made in the listener rotate along).
//
// The acceptance App declares landscape in its configuration, and the root page is restricted to
// portrait only when the window is created; this step lifts that temporarily, rotates, and rotates
// back.

/** @param {import("../main.js").StepContext} ctx */
export async function stepPageOverrides(ctx) {
  const { assert } = ctx;
  console.log('--- 页面的方向和状态栏 ---');

  /** @param {number} ms */
  const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
  /** @param {() => boolean} ready @param {number} ms */
  const until = async (ready, ms) => {
    for (let waited = 0; waited < ms && !ready(); waited += 50) await sleep(50);
    return ready();
  };
  /** @param {() => unknown} run */
  const thrown = (run) => {
    try { run(); return '没抛'; } catch (err) { return /** @type {Error} */ (err).name; }
  };
  /** @param {Promise<unknown>} promise */
  const outcome = (promise) => promise.then(
    () => 'ok', (err) => /** @type {Error} */ (err).name + ': ' + /** @type {Error} */ (err).message);

  // ===== Properties: defaults, reads and writes =====
  const page = new UIViewController();
  // Measured: the default allows all four orientations (Apple's documentation says the iPhone
  // default excludes upside down, which doesn't match the measurement)
  assert('supportedInterfaceOrientations 默认：四个方向',
         page.supportedInterfaceOrientations.join(','), 'portrait,portraitUpsideDown,landscapeLeft,landscapeRight');
  if (iosMajor() >= 26) {
    assert('prefersInterfaceOrientationLocked 默认 false', page.prefersInterfaceOrientationLocked, false);
  } else {
    assert('prefersInterfaceOrientationLocked 在 iOS 26 以下为 undefined',
           page.prefersInterfaceOrientationLocked, undefined);
  }
  assert('prefersStatusBarHidden 默认 false', page.prefersStatusBarHidden, false);
  assert('preferredStatusBarStyle 默认 default', page.preferredStatusBarStyle, 'default');
  assert('preferredInterfaceOrientationForPresentation 默认是一个方向名',
         ['portrait', 'portraitUpsideDown', 'landscapeLeft', 'landscapeRight', 'unknown']
           .includes(page.preferredInterfaceOrientationForPresentation), true);
  console.log('  preferredInterfaceOrientationForPresentation 默认 = ' + page.preferredInterfaceOrientationForPresentation);

  page.supportedInterfaceOrientations = ['portrait'];
  assert('supportedInterfaceOrientations 写进去读得回来', page.supportedInterfaceOrientations.join(','), 'portrait');
  page.supportedInterfaceOrientations = ['landscape'];
  assert('landscape 是两种横屏的合称，读回来拆开',
         page.supportedInterfaceOrientations.join(','), 'landscapeLeft,landscapeRight');
  page.supportedInterfaceOrientations = /** @type {any} */ (['portrait', 'sideways']);
  assert('有一个不认识的名字：整次不生效', page.supportedInterfaceOrientations.join(','), 'landscapeLeft,landscapeRight');
  page.supportedInterfaceOrientations = [];
  assert('空数组不生效（系统要求至少一个方向）',
         page.supportedInterfaceOrientations.join(','), 'landscapeLeft,landscapeRight');

  page.preferredInterfaceOrientationForPresentation = 'landscapeRight';
  assert('preferredInterfaceOrientationForPresentation 写得进去',
         page.preferredInterfaceOrientationForPresentation, 'landscapeRight');
  if (iosMajor() >= 26) {
    page.prefersInterfaceOrientationLocked = true;
    assert('prefersInterfaceOrientationLocked 写得进去', page.prefersInterfaceOrientationLocked, true);
  }
  page.prefersStatusBarHidden = /** @type {any} */ (1);
  assert('prefersStatusBarHidden 按布尔转', page.prefersStatusBarHidden, true);
  page.preferredStatusBarStyle = 'lightContent';
  assert('preferredStatusBarStyle 写得进去', page.preferredStatusBarStyle, 'lightContent');
  page.preferredStatusBarStyle = /** @type {any} */ ('purple');
  assert('preferredStatusBarStyle 写错：不变', page.preferredStatusBarStyle, 'lightContent');
  for (const name of /** @type {const} */ (['setNeedsUpdateOfSupportedInterfaceOrientations',
                                             'setNeedsStatusBarAppearanceUpdate'])) {
    assert(name + '() 能调', thrown(() => page[name]()), '没抛');
  }
  if (iosMajor() >= 26) {
    assert('setNeedsUpdateOfPrefersInterfaceOrientationLocked() 能调',
           thrown(() => page.setNeedsUpdateOfPrefersInterfaceOrientationLocked?.()), '没抛');
  } else {
    assert('setNeedsUpdateOfPrefersInterfaceOrientationLocked 在 iOS 26 以下为 undefined',
           page.setNeedsUpdateOfPrefersInterfaceOrientationLocked, undefined);
  }

  const nav = new UINavigationController(new UIViewController());
  nav.supportedInterfaceOrientations = ['portrait'];
  nav.preferredStatusBarStyle = 'darkContent';
  assert('导航控制器也有这几个属性',
         nav.supportedInterfaceOrientations.join(',') + ' ' + nav.preferredStatusBarStyle, 'portrait darkContent');
  // The system's pages (alerts, share sheets and so on) aren't subclasses the runtime pre-built;
  // setting these properties on them throws
  const alert = UIAlertController.alertControllerWithTitle('t', { message: null, preferredStyle: 'alert' });
  assert('系统的页面上设 prefersStatusBarHidden：抛 TypeError',
         thrown(() => { alert.prefersStatusBarHidden = true; }), 'TypeError');
  assert('系统的页面上读得到系统的值', typeof alert.prefersStatusBarHidden, 'boolean');
  const tabs = new UITabBarController();
  tabs.prefersStatusBarHidden = true;
  assert('标签控制器也有这几个属性', tabs.prefersStatusBarHidden, true);

  // ===== Status bar: once written, the system really follows it =====
  // The system listens to the topmost full-screen page. Present a page of our own full screen to
  // test, regardless of what the root page is
  const scene = ctx.scene;
  const root = /** @type {UIViewController} */ (ctx.win.rootViewController);
  let host = root;
  while (host.presentedViewController !== null) host = host.presentedViewController;
  const bar = scene.statusBarManager;
  assert('statusBarManager 是 UIStatusBarManager', bar instanceof UIStatusBarManager, true);
  assert('statusBarFrame 是 CGRect', bar.statusBarFrame instanceof CGRect, true);
  {
    const shown = new UIViewController();
    shown.modalPresentationStyle = 'fullScreen';
    await host.presentViewController(shown, { animated: false });
    assert('全屏弹出的页面：状态栏默认显示', await until(() => !bar.isStatusBarHidden, 2000), true);
    shown.prefersStatusBarHidden = true;
    assert('prefersStatusBarHidden = true：状态栏藏起来了', await until(() => bar.isStatusBarHidden, 2000), true);
    shown.prefersStatusBarHidden = false;
    assert('改回 false：状态栏又出来了', await until(() => !bar.isStatusBarHidden, 2000), true);
    shown.preferredStatusBarStyle = 'lightContent';
    assert('preferredStatusBarStyle：状态栏的样式跟着变',
           await until(() => bar.statusBarStyle === 'lightContent', 2000), true);
    await host.dismissViewController({ animated: false });
  }
  {
    // Inside a navigation controller: when the navigation controller hasn't overridden it, the
    // system listens to the page the navigation controller shows
    const top = new UIViewController();
    const stack = new UINavigationController(top);
    stack.modalPresentationStyle = 'fullScreen';
    await host.presentViewController(stack, { animated: false });
    top.prefersStatusBarHidden = true;
    assert('导航控制器里：设在它显示的页面上，状态栏藏起来了',
           await until(() => bar.isStatusBarHidden, 2000), true);
    top.prefersStatusBarHidden = false;
    await host.dismissViewController({ animated: false });
  }
  {
    const child = new UIViewController();
    const ownStack = new UINavigationController(child);
    ownStack.modalPresentationStyle = 'fullScreen';
    await host.presentViewController(ownStack, { animated: false });
    ownStack.prefersStatusBarHidden = true;
    await sleep(500);
    console.log('  设在导航控制器上：状态栏藏没藏 = ' + bar.isStatusBarHidden);
    ownStack.prefersStatusBarHidden = false;
    await host.dismissViewController({ animated: false });
  }

  // ===== The scene's geometry =====
  const geometry = scene.effectiveGeometry;
  assert('effectiveGeometry 是 UIWindowSceneGeometry', geometry instanceof UIWindowSceneGeometry, true);
  assert('现在是竖屏', geometry.interfaceOrientation, 'portrait');
  if (iosMajor() >= 26) {
    assert('isInterfaceOrientationLocked 是布尔', typeof geometry.isInterfaceOrientationLocked, 'boolean');
    assert('isInteractivelyResizing 是 false', geometry.isInteractivelyResizing, false);
  } else {
    assert('isInterfaceOrientationLocked 在 iOS 26 以下为 undefined',
           geometry.isInterfaceOrientationLocked, undefined);
    assert('isInteractivelyResizing 在 iOS 26 以下为 undefined',
           geometry.isInteractivelyResizing, undefined);
  }
  assert('UIWindowSceneGeometry 不能 new', thrown(() => new (/** @type {any} */ (UIWindowSceneGeometry))()), 'TypeError');

  const prefs = new UIWindowSceneGeometryPreferencesIOS(['landscapeRight']);
  assert('偏好的方向读得回来', prefs.interfaceOrientations.join(','), 'landscapeRight');
  prefs.interfaceOrientations = ['portrait', 'landscapeLeft'];
  assert('偏好的方向可写', prefs.interfaceOrientations.join(','), 'portrait,landscapeLeft');
  assert('不带参数：没有偏好', new UIWindowSceneGeometryPreferencesIOS().interfaceOrientations.length, 0);
  assert('构造时写错方向名：抛 TypeError',
         thrown(() => new UIWindowSceneGeometryPreferencesIOS(/** @type {any} */ (['sideways']))), 'TypeError');

  // ===== Requesting rotation =====
  assert('已经是竖屏，请求竖屏：当场兑现',
         await outcome(scene.requestGeometryUpdateWithPreferences(new UIWindowSceneGeometryPreferencesIOS(['portrait']))),
         'ok');
  assert('没有偏好的方向：抛 TypeError',
         thrown(() => scene.requestGeometryUpdateWithPreferences(new UIWindowSceneGeometryPreferencesIOS())), 'TypeError');
  assert('参数不是偏好对象：抛 TypeError',
         thrown(() => scene.requestGeometryUpdateWithPreferences(/** @type {any} */ ({}))), 'TypeError');
  // The root page allows only portrait (set when the window was created): the system refuses. This
  // shows the system really asked the page's property
  root.supportedInterfaceOrientations = ['portrait'];
  const refused = await outcome(scene.requestGeometryUpdateWithPreferences(
    new UIWindowSceneGeometryPreferencesIOS(['landscapeRight'])));
  assert('根页面只允许竖屏时请求横屏：拒绝，是系统给的 NSError', refused.startsWith('NSError: '), true);
  assert('拒绝的原因是页面不支持', refused.includes('supported by the view controller'), true);

  // Lift it, then rotate
  root.supportedInterfaceOrientations = ['portrait', 'landscapeRight'];
  const follower = new UIView();
  follower.frame = new CGRect(0, 0, 10, 10);
  root.view.addSubview(follower);
  /** @type {{ kind: boolean, previous: string, now: string, animated: string[] }[]} */
  const changes = [];
  /** @param {Event} e */
  const onGeometry = (e) => {
    follower.frame = new CGRect(0, 100, 10, 10);
    changes.push({
      kind: e instanceof UIWindowSceneGeometryChangeEvent,
      previous: /** @type {UIWindowSceneGeometryChangeEvent} */ (e).previousInterfaceOrientation,
      now: scene.effectiveGeometry.interfaceOrientation,
      animated: follower.layer.animationKeys(),
    });
  };
  scene.addEventListener('geometrychange', onGeometry);
  const turned = await outcome(scene.requestGeometryUpdateWithPreferences(
    new UIWindowSceneGeometryPreferencesIOS(['landscapeRight'])));
  assert('请求横屏：兑现', turned, 'ok');
  assert('兑现时已经是横屏', scene.effectiveGeometry.interfaceOrientation, 'landscapeRight');
  const change = changes[0];
  assert('geometrychange 来了', change !== undefined, true);
  if (change !== undefined) {
    assert('geometrychange：previousInterfaceOrientation', change.previous, 'portrait');
    assert('geometrychange：是 UIWindowSceneGeometryChangeEvent', change.kind, true);
    assert('geometrychange：监听器里读到的已经是新方向', change.now, 'landscapeRight');
    assert('geometrychange：监听器里挪的视图跟着转屏动画走', change.animated.includes('position'), true);
  }
  assert('横屏时根视图变宽了', root.view.bounds.width > root.view.bounds.height, true);

  // Rotate back, then tighten again
  assert('请求竖屏：兑现', await outcome(scene.requestGeometryUpdateWithPreferences(
    new UIWindowSceneGeometryPreferencesIOS(['portrait']))), 'ok');
  assert('转回竖屏了', scene.effectiveGeometry.interfaceOrientation, 'portrait');
  scene.removeEventListener('geometrychange', onGeometry);
  root.supportedInterfaceOrientations = ['portrait'];
  follower.removeFromSuperview();
}
