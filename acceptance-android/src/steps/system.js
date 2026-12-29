// Acceptance step for ConnectivityManager (NetworkCapabilities & callbacks),
// WindowInsets / Insets / WindowInsetsType / WindowInsetsController, and Choreographer.

/** @param {() => unknown} fn */
function thrown(fn) {
  try {
    fn();
    return null;
  } catch (err) {
    return err;
  }
}

/**
 * @param {{ assert: (name: string, actual: unknown, expected: unknown) => void, activity?: Activity }} ctx
 */
export async function stepSystem(ctx) {
  const { assert, activity } = ctx;

  // 1. ConnectivityManager & NetworkCapabilities
  const cm = application.connectivityManager;
  assert('system: application.connectivityManager instanceof ConnectivityManager', cm instanceof ConnectivityManager, true);
  assert('system: ConnectivityManager instanceof EventTarget', cm instanceof EventTarget, true);
  assert('system: isActiveNetworkMetered 返回 boolean', typeof cm.isActiveNetworkMetered(), 'boolean');

  const activeNet = cm.activeNetwork;
  assert('system: activeNetwork 为 null 或 Network 实例', activeNet === null || activeNet instanceof Network, true);

  let initialCapabilities = null;
  if (activeNet !== null) {
    const caps = cm.getNetworkCapabilities(activeNet);
    initialCapabilities = caps;
    assert('system: getNetworkCapabilities 返回 NetworkCapabilities 或 null', caps === null || caps instanceof NetworkCapabilities, true);
    if (caps !== null) {
      assert('system: hasCapability("internet") 返回 boolean', typeof caps.hasCapability('internet'), 'boolean');
      assert('system: hasTransport("wifi") 返回 boolean', typeof caps.hasTransport('wifi'), 'boolean');
      assert('system: linkDownstreamBandwidthKbps 是有限数字', Number.isFinite(caps.linkDownstreamBandwidthKbps), true);
      assert(
        'system: 非法 capability 名抛 TypeError',
        thrown(() => caps.hasCapability(/** @type {any} */ ('quantumLink'))) instanceof TypeError,
        true,
      );
    }
  }

  let gotConnCallback = false;
  const onAvail = (/** @type {NetworkEvent} */ e) => {
    gotConnCallback = true;
    assert('system: NetworkEvent.network instanceof Network', e.network instanceof Network, true);
  };
  const onCaps = (/** @type {NetworkCapabilitiesEvent} */ e) => {
    gotConnCallback = true;
    assert('system: NetworkCapabilitiesEvent.capabilities instanceof NetworkCapabilities', e.capabilities instanceof NetworkCapabilities, true);
  };
  const onLost = () => {};
  const onBlocked = () => {};
  cm.addEventListener('available', onAvail);
  cm.addEventListener('capabilitieschange', onCaps);
  cm.addEventListener('lost', onLost);
  cm.addEventListener('blockedstatuschange', onBlocked);
  if (activeNet !== null && initialCapabilities !== null) {
    await new Promise((r) => setTimeout(r, 400));
    assert('system: 已联网设备注册监听后收到默认网络回调', gotConnCallback, true);
  }
  cm.removeEventListener('available', onAvail);
  cm.removeEventListener('capabilitieschange', onCaps);
  cm.removeEventListener('lost', onLost);
  cm.removeEventListener('blockedstatuschange', onBlocked);

  // 2. Insets, WindowInsetsType, WindowInsets, WindowInsetsController
  const iA = Insets.of(10, 20, 30, 40);
  const iB = Insets.of(1, 2, 3, 4);
  const iSum = Insets.add(iA, iB);
  assert('system: Insets.of / add 正确计算 px 字段', iSum.left === 11 && iSum.top === 22 && iSum.right === 33 && iSum.bottom === 44, true);
  const iMin = Insets.min(iA, iB);
  assert('system: Insets.min 正确', iMin.left === 1 && iMin.bottom === 4, true);

  assert('system: WindowInsetsType.statusBars() > 0', WindowInsetsType.statusBars() > 0, true);
  assert('system: WindowInsetsType.ime() > 0', WindowInsetsType.ime() > 0, true);
  assert('system: WindowInsetsType.navigationBars() > 0', WindowInsetsType.navigationBars() > 0, true);

  if (activity) {
    const ic = activity.windowInsetsController;
    assert('system: Activity.windowInsetsController instanceof WindowInsetsController', ic instanceof WindowInsetsController, true);
    if (ic) {
      assert('system: systemBarsBehavior 为合法枚举', ic.systemBarsBehavior === 'default' || ic.systemBarsBehavior === 'showTransientBarsBySwipe', true);
      assert('system: systemBarsAppearance 为数组', Array.isArray(ic.systemBarsAppearance), true);
    }

    const host = new FrameLayout(activity);
    let insetsSeen = null;
    const onInsets = (/** @type {WindowInsetsEvent} */ e) => {
      if (e.insets instanceof WindowInsets) insetsSeen = e.insets;
    };
    host.addEventListener('insetschange', onInsets);

    const laidOut = new Promise((resolve) => {
      host.addEventListener('layout', () => resolve(true), { once: true });
      setTimeout(() => resolve(false), 3000);
    });
    activity.setContentView(host);
    await laidOut;
    host.requestApplyInsets();
    await new Promise((r) => setTimeout(r, 150));

    const wi = insetsSeen || host.rootWindowInsets;
    assert('system: 获取到 WindowInsets 实例', wi instanceof WindowInsets, true);
    if (wi) {
      const statusInsets = wi.getInsets(WindowInsetsType.statusBars());
      assert('system: 状态栏顶部 inset > 0 (原生 px)', statusInsets.top > 0, true);
      const imeVisible = wi.isVisible(WindowInsetsType.ime());
      assert('system: isVisible(ime) 返回 boolean', typeof imeVisible, 'boolean');
    }
    host.removeEventListener('insetschange', onInsets);
  }

  // 3. Choreographer frame callbacks (dispatch & cancellation)
  const ch = Choreographer.getInstance();
  assert('system: Choreographer.getInstance() 返回 Choreographer 实例', ch instanceof Choreographer, true);

  let canceledRan = false;
  const canceledToken = ch.postFrameCallback(() => { canceledRan = true; });
  ch.removeFrameCallback(canceledToken);

  const frameNanos = await new Promise((resolve) => {
    const timer = setTimeout(() => resolve(-1), 2000);
    ch.postFrameCallback((nanos) => {
      clearTimeout(timer);
      resolve(nanos);
    });
  });
  assert('system: Choreographer 被取消的帧回调未执行', canceledRan, false);
  assert('system: Choreographer.postFrameCallback 返回有效 frameTimeNanos', typeof frameNanos === 'number' && frameNanos > 0, true);
}
