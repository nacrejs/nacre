// Acceptance step for Application and Activity lifecycle / configuration / back / events.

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
export async function stepApp(ctx) {
  const { assert, activity } = ctx;

  // 1. Application properties & constructors
  assert('app: application instanceof Application', application instanceof Application, true);
  assert('app: application instanceof EventTarget', application instanceof EventTarget, true);
  assert('app: new Application() 抛 TypeError', thrown(() => new /** @type {any} */ (Application)()) instanceof TypeError, true);
  assert('app: application.packageName 为 com.test.test', application.packageName, 'com.test.test');
  assert('app: application.versionCode 为有限整数', typeof application.versionCode === 'number' && Number.isInteger(application.versionCode), true);

  if (activity && (activity.lifecycleState === 'created' || activity.lifecycleState === 'initialized')) {
    assert('app: activitycreate 当帧尚未 onStart 时 isForeground 为 false', application.isForeground, false);
    let sawForeground = false;
    const fgPromise = new Promise((resolve) => {
      const timer = setTimeout(() => resolve(false), 3000);
      application.addEventListener('foreground', () => {
        sawForeground = true;
        clearTimeout(timer);
        resolve(true);
      }, { once: true });
    });
    const startPromise = new Promise((resolve) => {
      const timer = setTimeout(() => resolve(false), 3000);
      activity.addEventListener('start', () => {
        clearTimeout(timer);
        resolve(true);
      }, { once: true });
    });
    assert('app: 等到 foreground 与 activity start 事件', (await fgPromise) && (await startPromise) && sawForeground, true);
  }
  assert('app: onStart 后 application.isForeground === true', application.isForeground, true);

  // 2. openURL error / unhandled rejection cases
  const noArgOpenErr = await /** @type {any} */ (application).openURL().catch((/** @type {unknown} */ e) => e);
  assert('app: openURL() 无参 reject TypeError', noArgOpenErr instanceof TypeError, true);
  const unresolvable = await application.openURL('nacre-unknown-scheme://nowhere');
  assert('app: openURL 无处理应用时返回 false', unresolvable, false);

  // 3. Event constructors validation
  const badTrim = thrown(() => new TrimMemoryEvent('trimmemory', { level: /** @type {any} */ ('') }));
  assert('app: TrimMemoryEvent 空 level 抛 TypeError', badTrim instanceof TypeError, true);
  const goodBack = new BackEvent('backprogress', { progress: 0.5, touchX: 120, touchY: 400, swipeEdge: 'left' });
  assert('app: BackEvent 保留原生 px 坐标', goodBack.touchX === 120 && goodBack.touchY === 400 && goodBack.swipeEdge === 'left', true);

  if (!activity) return;

  // 4. Activity lifecycleState, handlesBack, configuration
  assert('app: activity.lifecycleState 为合法状态', ['created', 'started', 'resumed'].includes(activity.lifecycleState), true);
  assert('app: activity.handlesBack 默认 false', activity.handlesBack, false);
  activity.handlesBack = true;
  assert('app: activity.handlesBack 可设为 true', activity.handlesBack, true);
  activity.handlesBack = false;

  const cfg = activity.configuration;
  assert('app: configuration.orientation 为 portrait 或 landscape', cfg.orientation === 'portrait' || cfg.orientation === 'landscape', true);
  assert('app: configuration.density 与 activity.density 一致', cfg.density === activity.density, true);
  assert('app: configuration.screenWidthDp > 0', typeof cfg.screenWidthDp === 'number' && cfg.screenWidthDp > 0, true);
  assert('app: configuration.locales 是非空数组', Array.isArray(cfg.locales) && cfg.locales.length > 0, true);
  assert('app: configuration.layoutDirection 为 ltr 或 rtl', cfg.layoutDirection === 'ltr' || cfg.layoutDirection === 'rtl', true);

  // OpenURLEvent construction check
  const openEv = new OpenURLEvent('openurl', { url: 'nacre://test', activity });
  assert('app: OpenURLEvent.activity === activity', openEv.activity, activity);
  assert('app: OpenURLEvent.url === nacre://test', openEv.url, 'nacre://test');
}
