// Connectivity: application.connectivityManager (Android's ConnectivityManager and
// NetworkCapabilities).

/**
 * What was thrown: "没抛" (not thrown) if nothing was thrown, otherwise the error's name
 * @param {() => unknown} fn
 */
function thrown(fn) {
  try {
    fn();
    return '没抛';
  } catch (err) {
    return err instanceof Error ? err.name : typeof err;
  }
}

/** @param {number} ms */
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

/**
 * Waits until check() is true, for at most ms milliseconds
 * @param {() => boolean} check
 * @param {number} ms
 */
async function until(check, ms) {
  const end = Date.now() + ms;
  while (!check() && Date.now() < end) await sleep(50);
  return check();
}

/** @param {import("../main.js").StepContext} ctx */
export async function stepConnectivity(ctx) {
  const { assert } = ctx;
  const g = /** @type {any} */ (globalThis);
  const app = /** @type {any} */ (application);

  console.log('--- 网络状态：ConnectivityManager ---');
  assert('ConnectivityManager 在全局', typeof g.ConnectivityManager, 'function');
  assert('NetworkCapabilities 在全局', typeof g.NetworkCapabilities, 'function');
  assert('NetworkCallbackEvent 在全局', typeof g.NetworkCallbackEvent, 'function');
  assert('NetworkCapabilitiesEvent 在全局', typeof g.NetworkCapabilitiesEvent, 'function');
  assert('NetworkBlockedStatusEvent 在全局', typeof g.NetworkBlockedStatusEvent, 'function');
  assert('不直接暴露 iOS 式的 network 属性', 'network' in application, false);

  const cm = app.connectivityManager;
  assert('application.connectivityManager 是 ConnectivityManager',
         typeof g.ConnectivityManager === 'function' && cm instanceof g.ConnectivityManager, true);
  assert('ConnectivityManager 是 EventTarget', cm instanceof EventTarget, true);
  assert('每次读是同一个 connectivityManager', app.connectivityManager === cm, true);
  assert('application.connectivityManager 只读，写抛 TypeError',
         thrown(() => { app.connectivityManager = null; }), 'TypeError');
  assert('ConnectivityManager 不能 new', thrown(() => new g.ConnectivityManager()), 'TypeError');
  assert('NetworkCapabilities 不能 new', thrown(() => new g.NetworkCapabilities()), 'TypeError');

  // Explicitly unsupported Java callback methods (subscriptions use addEventListener)
  for (const name of ['registerNetworkCallback', 'registerDefaultNetworkCallback', 'unregisterNetworkCallback']) {
    assert('不暴露 ' + name, name in cm, false);
  }

  // Current active network capabilities snapshot
  const caps = cm.activeNetworkCapabilities;
  assert('activeNetworkCapabilities 是 NetworkCapabilities 或 null',
         caps === null || (typeof g.NetworkCapabilities === 'function' && caps instanceof g.NetworkCapabilities), true);
  assert('activeNetworkCapabilities 只读，写抛 TypeError',
         thrown(() => { cm.activeNetworkCapabilities = null; }), 'TypeError');

  if (caps !== null) {
    assert('hasTransport 方法存在', typeof caps.hasTransport, 'function');
    assert('hasCapability 方法存在', typeof caps.hasCapability, 'function');
    assert('hasTransport("wifi") 返回布尔', typeof caps.hasTransport('wifi'), 'boolean');
    assert('hasCapability("internet") 返回布尔', typeof caps.hasCapability('internet'), 'boolean');
    assert('hasCapability("validated") 返回布尔', typeof caps.hasCapability('validated'), 'boolean');
    assert('测试机连着网：至少有一个 transport 为真',
           ['wifi', 'cellular', 'ethernet', 'vpn', 'bluetooth', 'wifiAware', 'lowpan', 'usb']
             .some((t) => caps.hasTransport(t)), true);
    assert('测试机网络能力有 internet', caps.hasCapability('internet'), true);
    assert('linkDownstreamBandwidthKbps 是非负整数',
           typeof caps.linkDownstreamBandwidthKbps === 'number' && caps.linkDownstreamBandwidthKbps >= 0, true);
    assert('linkUpstreamBandwidthKbps 是非负整数',
           typeof caps.linkUpstreamBandwidthKbps === 'number' && caps.linkUpstreamBandwidthKbps >= 0, true);
    assert('signalStrength 是整数或 null',
           caps.signalStrength === null || Number.isInteger(caps.signalStrength), true);

    assert('hasTransport 缺参抛 TypeError', thrown(() => caps.hasTransport()), 'TypeError');
    assert('hasTransport 写错值抛 TypeError', thrown(() => caps.hasTransport('5g')), 'TypeError');
    assert('hasCapability 缺参抛 TypeError', thrown(() => caps.hasCapability()), 'TypeError');
    assert('hasCapability 写错值抛 TypeError', thrown(() => caps.hasCapability('online')), 'TypeError');
    assert('NetworkCapabilities 字段只读，写抛 TypeError',
           thrown(() => { caps.linkDownstreamBandwidthKbps = 1; }), 'TypeError');
  }

  // Event class constructors and validation
  if (typeof g.NetworkCallbackEvent === 'function') {
    const ev = new g.NetworkCallbackEvent('available', { networkHandle: 42 });
    assert('NetworkCallbackEvent 继承 Event', ev instanceof Event, true);
    assert('NetworkCallbackEvent.networkHandle', ev.networkHandle, 42);
    assert('NetworkCallbackEvent 缺 networkHandle 抛 TypeError',
           thrown(() => new g.NetworkCallbackEvent('available', {})), 'TypeError');
  }
  if (typeof g.NetworkCapabilitiesEvent === 'function' && caps !== null) {
    const ev = new g.NetworkCapabilitiesEvent('capabilitieschange', {
      networkHandle: 42, networkCapabilities: caps,
    });
    assert('NetworkCapabilitiesEvent 继承 Event', ev instanceof Event, true);
    assert('NetworkCapabilitiesEvent.networkCapabilities', ev.networkCapabilities === caps, true);
    assert('NetworkCapabilitiesEvent 缺 networkCapabilities 抛 TypeError',
           thrown(() => new g.NetworkCapabilitiesEvent('capabilitieschange', { networkHandle: 42 })), 'TypeError');
  }
  if (typeof g.NetworkBlockedStatusEvent === 'function') {
    const ev = new g.NetworkBlockedStatusEvent('blockedstatuschange', { networkHandle: 42, blocked: true });
    assert('NetworkBlockedStatusEvent.blocked', ev.blocked, true);
  }

  // Registering default network callback triggers initial onAvailable + onCapabilitiesChanged +
  // onBlockedStatusChanged on Android when an active network exists
  /** @type {any[]} */
  const availableEvents = [];
  /** @type {any[]} */
  const capEvents = [];
  /** @type {any[]} */
  const blockedEvents = [];
  /** @type {any[]} */
  const lostEvents = [];
  const onAvailable = (/** @type {any} */ e) => availableEvents.push(e);
  const onCaps = (/** @type {any} */ e) => capEvents.push(e);
  const onBlocked = (/** @type {any} */ e) => blockedEvents.push(e);
  const onLost = (/** @type {any} */ e) => lostEvents.push(e);

  cm.addEventListener('available', onAvailable);
  cm.addEventListener('capabilitieschange', onCaps);
  cm.addEventListener('blockedstatuschange', onBlocked);
  cm.addEventListener('lost', onLost);

  assert('注册默认网络回调后收到 available 事件', await until(() => availableEvents.length > 0, 5000), true);
  assert('注册默认网络回调后收到 capabilitieschange 事件', await until(() => capEvents.length > 0, 5000), true);
  assert('注册默认网络回调后收到 blockedstatuschange 事件', await until(() => blockedEvents.length > 0, 5000), true);

  if (availableEvents.length > 0) {
    const av = availableEvents[0];
    assert('available 是 NetworkCallbackEvent、不可取消、target 是 connectivityManager',
           av instanceof g.NetworkCallbackEvent && !av.cancelable && av.target === cm, true);
    assert('available.networkHandle 是正整数', typeof av.networkHandle === 'number' && av.networkHandle > 0, true);
  }
  if (capEvents.length > 0) {
    const ce = capEvents[0];
    assert('capabilitieschange 是 NetworkCapabilitiesEvent', ce instanceof g.NetworkCapabilitiesEvent, true);
    assert('capabilitieschange.networkCapabilities 是 NetworkCapabilities',
           ce.networkCapabilities instanceof g.NetworkCapabilities, true);
  }
  if (blockedEvents.length > 0) {
    const be = blockedEvents[0];
    assert('blockedstatuschange 是 NetworkBlockedStatusEvent', be instanceof g.NetworkBlockedStatusEvent, true);
    assert('blockedstatuschange.blocked 是布尔', typeof be.blocked, 'boolean');
  }

  cm.removeEventListener('available', onAvailable);
  cm.removeEventListener('capabilitieschange', onCaps);
  cm.removeEventListener('blockedstatuschange', onBlocked);
  cm.removeEventListener('lost', onLost);
  void lostEvents;
}
