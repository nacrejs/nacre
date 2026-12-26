// App layer: application's package info, openURL(), trimmemory, openurl; the activity lifecycle,
// back, configuration changes.
//
// Most system events need outside help to trigger: pressing the back key, swiping from the screen
// edge, returning to the foreground, opening with a URL, sending a memory warning, switching dark
// mode. JS logs a line "[acceptance] <command> <arguments>" and run-device.sh carries it out. This
// step leaves the App (openURL opens a browser) and at the end also closes the activity and opens a
// new one with a URL, so it runs after all other steps.
//
// When an activity is created the runtime dispatches activitycreate synchronously; the activity's
// start and resume must be subscribed at that moment to be caught. main.js calls watchApp(activity)
// in the listener of the first activitycreate; activities created later (the one closed and
// reopened by the last of the basic steps, the one this step opens with a URL at the end) are
// subscribed by watchApp itself in activitycreate.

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

// ---- Record the received events in order, wait for the next one of a kind ----

/**
 * page: the activity for events on an activity, null for events on application.
 * pages: how many entries application.activities had at the moment of dispatch
 * @typedef {{ type: string, event: Event, page: Activity | null, pages: number }} Entry
 */

/** @type {Entry[]} */
const record = [];
/** @type {{ type: string, test: (e: Entry) => boolean, resolve: (e: Event | null) => void, timer: ReturnType<typeof setTimeout> }[]} */
const waiters = [];

/** @param {string} type @param {Event} event @param {Activity | null} page */
function push(type, event, page) {
  const entry = { type, event, page, pages: application.activities.length };
  record.push(entry);
  for (const w of waiters.slice()) {
    if (w.type !== type || !w.test(entry)) continue;
    waiters.splice(waiters.indexOf(w), 1);
    clearTimeout(w.timer);
    w.resolve(event);
  }
}

// The next event of this type (matching test) from now on; null on timeout. Must be called before
// triggering it
/**
 * @param {string} type @param {number} ms
 * @param {(e: Entry) => boolean} [test]
 * @returns {Promise<Event | null>}
 */
function next(type, ms, test) {
  return new Promise((resolve) => {
    /** @type {{ type: string, test: (e: Entry) => boolean, resolve: (e: Event | null) => void, timer: ReturnType<typeof setTimeout> }} */
    const w = {
      type,
      test: test ?? (() => true),
      resolve,
      timer: setTimeout(() => {
        waiters.splice(waiters.indexOf(w), 1);
        resolve(null);
      }, ms),
    };
    waiters.push(w);
  });
}

// The event names an activity received from entry index on (excluding backprogress: one gesture
// sends many)
/** @param {number} index @param {Activity} page */
const typesSince = (index, page) =>
  record.slice(index).filter((r) => r.page === page).map((r) => r.type).filter((t) => t !== 'backprogress');

// The four lifecycle events of an activity from entry index on
/** @param {number} index @param {Activity} page */
const lifecycleSince = (index, page) =>
  typesSince(index, page).filter((t) => ['start', 'resume', 'pause', 'stop'].includes(t)).join(',');

// Waits for the next type event on application and records onEvent's return value during the
// dispatch
/**
 * @template T
 * @param {string} type @param {number} ms @param {(e: Event) => T} onEvent
 * @returns {Promise<T | null>}
 */
function nextApplicationEvent(type, ms, onEvent) {
  return new Promise((resolve) => {
    const timer = setTimeout(() => {
      application.removeEventListener(type, listener);
      resolve(null);
    }, ms);
    /** @param {Event} e */
    function listener(e) {
      clearTimeout(timer);
      application.removeEventListener(type, listener);
      resolve(onEvent(e));
    }
    application.addEventListener(type, listener);
  });
}

// ---- The moment each activity is created ----

const pageEvents = ['start', 'resume', 'pause', 'stop', 'back', 'backstart', 'backprogress', 'backcancel',
                    'configurationchange'];

/** @type {{ activity: Activity, stateAtCreate: string }[]} */
const created = [];

/** @param {Activity} activity */
function watchActivity(activity) {
  if (created.some((c) => c.activity === activity)) return;
  created.push({ activity, stateAtCreate: activity.lifecycleState });
  for (const type of pageEvents) {
    activity.addEventListener(type, (e) => {
      if (type !== 'backprogress') {
        console.log('  页面 ' + created.findIndex((c) => c.activity === activity) + ' 收到 ' + type +
                    '，此刻 lifecycleState = ' + activity.lifecycleState);
      }
      push(type, e, activity);
    });
  }
}

/** @param {Event} e */
function recordOpenURL(e) {
  console.log('  application 收到 openurl，url = ' + /** @type {any} */ (e).url);
  push('openurl', e, null);
}

/** @param {Event} e */
function recordTrimMemory(e) {
  console.log('  application 收到 trimmemory，level = ' + /** @type {any} */ (e).level +
              '，此刻有 ' + application.activities.length + ' 个页面');
  push('trimmemory', e, null);
}

/** @param {Event} e */
function recordAppState(e) {
  console.log('  application 收到 ' + e.type + '，isForeground = ' + /** @type {any} */ (application).isForeground);
  push(e.type, e, null);
}

// Called in the listener of the first activitycreate: records the values read at this moment and
// subscribes to every event of this group
/** @param {Activity} activity */
export function watchApp(activity) {
  watchActivity(activity);
  application.addEventListener('activitycreate', (e) => watchActivity(/** @type {ActivityEvent} */ (e).activity));
  application.addEventListener('trimmemory', recordTrimMemory);
  application.addEventListener('openurl', recordOpenURL);
  application.addEventListener('foreground', recordAppState);
  application.addEventListener('background', recordAppState);
}

/** @param {import("../main.js").StepContext} ctx */
export async function stepApp(ctx) {
  const { assert } = ctx;
  console.log('  --- App 层 ---');
  if (created.length === 0) throw new Error('watchApp() was not called in the first activitycreate');
  const activity = ctx.activity;
  if (activity === undefined) throw new Error('no activity');

  // ===== Package info =====
  assert('packageName 是壳的包名', application.packageName, 'com.test.test');
  assert('versionName 是壳的版本名', application.versionName, '0.0.0');
  assert('versionCode 是壳的版本号', application.versionCode, 1);
  assert('packageName 写了抛 TypeError',
         thrown(() => { /** @type {any} */ (application).packageName = 'x'; }), 'TypeError');
  assert('versionName 写了抛 TypeError',
         thrown(() => { /** @type {any} */ (application).versionName = 'x'; }), 'TypeError');
  assert('versionCode 写了抛 TypeError',
         thrown(() => { /** @type {any} */ (application).versionCode = 2; }), 'TypeError');
  assert('没有 canOpenURL（明确不做）', typeof (/** @type {any} */ (application).canOpenURL), 'undefined');
  assert('有页面在前台时 application.isForeground 是 true', /** @type {any} */ (application).isForeground, true);
  assert('isForeground 写了抛 TypeError',
         thrown(() => { /** @type {any} */ (application).isForeground = false; }), 'TypeError');
  const fgFirst = record.find((r) => r.type === 'foreground')?.event ?? null;
  assert('首次有页面启动时来了 foreground', fgFirst !== null, true);
  assert('foreground 是普通的 Event、不可取消、target 是 application',
         fgFirst !== null && fgFirst.constructor === Event && !fgFirst.cancelable && fgFirst.target === application,
         true);

  // ===== The activity lifecycle: each activity subscribes in activitycreate =====
  const first = created[0];
  assert('第一个页面：activitycreate 那一刻 lifecycleState 是 created', first.stateAtCreate, 'created');
  // The last of the basic steps closed it with back
  assert('第一个页面：启动、被关掉，依次来了 start、resume、pause、stop', lifecycleSince(0, first.activity),
         'start,resume,pause,stop');
  assert('第一个页面关掉之后 lifecycleState 是 destroyed', first.activity.lifecycleState, 'destroyed');
  assert('基础最后一步再打开的页面也在 activitycreate 里订上了', created.length >= 2, true);
  const second = created[created.length - 1];
  assert('它就是现在的页面', second.activity === activity, true);
  assert('第二个页面：activitycreate 那一刻 lifecycleState 是 created', second.stateAtCreate, 'created');
  assert('第二个页面：activitycreate 里订的 start、resume 都来了', lifecycleSince(0, activity), 'start,resume');
  const startEvent = record.find((r) => r.type === 'start' && r.page === activity)?.event ?? null;
  assert('start 是普通的 Event', startEvent?.constructor === Event, true);
  assert('start 不可取消', startEvent?.cancelable, false);
  assert('start 的 target 是页面', startEvent?.target === activity, true);
  assert('resume 之后 lifecycleState 是 resumed', activity.lifecycleState, 'resumed');
  assert('lifecycleState 写了抛 TypeError',
         thrown(() => { /** @type {any} */ (activity).lifecycleState = 'created'; }), 'TypeError');
  assert('订阅 destroy 不抛，当自定义事件（明确不做）',
         thrown(() => activity.addEventListener('destroy', () => {})), '没抛');
  assert('订阅 create 不抛，当自定义事件（明确不做）',
         thrown(() => activity.addEventListener('create', () => {})), '没抛');
  assert('页面上没有 launchURL 了（冷启动带的地址也走 openurl）', 'launchURL' in activity, false);

  // ===== Configuration =====
  const config = activity.configuration;
  assert('configuration 是 Configuration', config instanceof Configuration, true);
  if (!(config instanceof Configuration)) return;
  console.log('  实测：' + JSON.stringify({
    orientation: config.orientation, screenWidth: config.screenWidth,
    screenHeight: config.screenHeight, smallestScreenWidth: config.smallestScreenWidth,
    density: config.density, fontScale: config.fontScale,
    isNightModeActive: config.isNightModeActive, locales: config.locales,
    layoutDirection: config.layoutDirection,
  }));
  /** @param {unknown} n */
  const positiveInt = (n) => typeof n === 'number' && Number.isInteger(n) && n > 0;
  assert('竖着拿，orientation 是 portrait', config.orientation, 'portrait');
  assert('screenWidth 是正整数（dp）', positiveInt(config.screenWidth), true);
  assert('screenHeight 是正整数（dp）', positiveInt(config.screenHeight), true);
  // Checked to be numbers just above
  const screenWidth = /** @type {number} */ (config.screenWidth);
  const screenHeight = /** @type {number} */ (config.screenHeight);
  assert('竖屏时高比宽大', screenHeight > screenWidth, true);
  assert('竖屏时 smallestScreenWidth 就是宽', config.smallestScreenWidth, config.screenWidth);
  assert('density 是正数（1 dp 是几个像素）', typeof config.density === 'number' && config.density > 0, true);
  assert('density 乘 160 是整数（每英寸的点数）', Number.isInteger(/** @type {number} */ (config.density) * 160), true);
  assert('fontScale 是正数', typeof config.fontScale === 'number' && config.fontScale > 0, true);
  assert('isNightModeActive 是布尔', typeof config.isNightModeActive, 'boolean');
  assert('locales 是非空的数组', Array.isArray(config.locales) && config.locales.length > 0, true);
  assert('locales 里都是字符串', config.locales.every((l) => typeof l === 'string' && l.length > 0), true);
  assert('locales 冻结着', Object.isFrozen(config.locales), true);
  assert('layoutDirection 是 ltr', config.layoutDirection, 'ltr');
  assert('没有带 Dp 后缀的旧名字', ['screenWidthDp', 'screenHeightDp', 'smallestScreenWidthDp', 'densityDpi']
    .some((n) => n in config), false);
  assert('每次读是一份新的快照', activity.configuration !== config, true);
  assert('Configuration 的字段写了抛 TypeError',
         thrown(() => { /** @type {any} */ (config).fontScale = 2; }), 'TypeError');
  assert('configuration 写了抛 TypeError',
         thrown(() => { /** @type {any} */ (activity).configuration = config; }), 'TypeError');
  assert('new Configuration() 抛 TypeError', thrown(() => new /** @type {any} */ (Configuration)()), 'TypeError');

  // ===== handlesBack: converted to a boolean per Web IDL =====
  assert('handlesBack 默认是 false', activity.handlesBack, false);
  activity.handlesBack = /** @type {any} */ ('false');
  assert("handlesBack = 'false' 得到 true", activity.handlesBack, true);
  activity.handlesBack = /** @type {any} */ (0);
  assert('handlesBack = 0 得到 false', activity.handlesBack, false);
  activity.handlesBack = /** @type {any} */ (1);
  assert('handlesBack = 1 得到 true', activity.handlesBack, true);
  activity.handlesBack = /** @type {any} */ (null);
  assert('handlesBack = null 得到 false', activity.handlesBack, false);

  // ===== Event classes =====
  // @ts-expect-error touchY is a number; the string is converted
  const be = new BackEvent('backprogress', { progress: 0.5, touchX: 10, touchY: '20', swipeEdge: 'right' });
  assert('BackEvent 继承 Event', be instanceof Event, true);
  assert('BackEvent 的 progress', be.progress, 0.5);
  assert('BackEvent 的 touchX', be.touchX, 10);
  assert('BackEvent 的 touchY 照 Web IDL 转成数', be.touchY, 20);
  assert('BackEvent 的 swipeEdge', be.swipeEdge, 'right');
  const beDefault = new BackEvent('backstart');
  assert('BackEvent 不带 init 时：progress 0，touchX、touchY 是 null，swipeEdge 是 none',
         JSON.stringify([beDefault.progress, beDefault.touchX, beDefault.touchY, beDefault.swipeEdge]),
         '[0,null,null,"none"]');
  assert('BackEvent 的 touchX 可以给 null',
         new BackEvent('backstart', { touchX: null, touchY: null }).touchX, null);
  assert('BackEvent 的字段写了抛 TypeError',
         thrown(() => { /** @type {any} */ (be).progress = 1; }), 'TypeError');
  assert('BackEvent 的 progress 不是数抛 TypeError',
         thrown(() => new BackEvent('backprogress', { progress: /** @type {any} */ ('abc') })), 'TypeError');
  assert('BackEvent 的 touchX 不是数抛 TypeError',
         thrown(() => new BackEvent('backprogress', { touchX: /** @type {any} */ ('abc') })), 'TypeError');
  assert('BackEvent.swipeEdge 写错抛 TypeError',
         thrown(() => new BackEvent('backstart', { swipeEdge: /** @type {any} */ ('top') })), 'TypeError');
  const te = new TrimMemoryEvent('trimmemory', { level: 'runningLow' });
  assert('TrimMemoryEvent 继承 Event', te instanceof Event, true);
  assert('TrimMemoryEvent 的 level', te.level, 'runningLow');
  assert('TrimMemoryEvent 不给 init 抛 TypeError',
         thrown(() => new /** @type {any} */ (TrimMemoryEvent)('trimmemory')), 'TypeError');
  assert('TrimMemoryEvent 缺少 level 抛 TypeError',
         thrown(() => new /** @type {any} */ (TrimMemoryEvent)('trimmemory', {})), 'TypeError');
  assert('TrimMemoryEvent.level 写错抛 TypeError',
         thrown(() => new TrimMemoryEvent('trimmemory', { level: /** @type {any} */ ('bogus') })), 'TypeError');
  const oe = new OpenURLEvent('openurl', { url: 'nacre-test://a', activity });
  assert('OpenURLEvent 继承 Event', oe instanceof Event, true);
  assert('OpenURLEvent 的 url', oe.url, 'nacre-test://a');
  assert('OpenURLEvent 的 activity', oe.activity === activity, true);
  assert('OpenURLEvent 不带 activity 抛 TypeError',
         thrown(() => new OpenURLEvent('openurl', /** @type {any} */ ({ url: 'nacre-test://a' }))), 'TypeError');
  assert('OpenURLEvent 的 activity 不是页面抛 TypeError',
         thrown(() => new OpenURLEvent('openurl', /** @type {any} */ ({ url: 'x', activity: {} }))), 'TypeError');

  // ===== openURL: error cases =====
  assert('openURL() 不带参数抛 TypeError', thrown(() => /** @type {any} */ (application).openURL()), 'TypeError');
  const nobody = application.openURL('nacre-nonexistent-scheme://test');
  assert('openURL 返回 Promise', nobody instanceof Promise, true);
  assert('没有 App 能处理的协议兑现为 false', await nobody, false);
  assert('空串兑现为 false', await application.openURL(''), false);

  // ===== Back: press the back key while handling back =====
  activity.handlesBack = true;
  let index = record.length;
  let pending = next('back', 10000);
  console.log('[acceptance] key back');
  let e = await pending;
  assert('接着返回时按返回键，来了 back', e !== null, true);
  assert('back 是普通的 Event', e?.constructor === Event, true);
  assert('back 不可取消', e?.cancelable, false);
  assert('back 的 target 是页面', e?.target === activity, true);
  assert('按返回键没有离开 App', lifecycleSince(index, activity), '');
  // Measured (Pixel 6, Android 17): the key also goes through predictive back, first a backstart
  // with no edge and progress 0, then back. No backprogress in between
  assert('按返回键的顺序是 backstart、back', typesSince(index, activity).join(','), 'backstart,back');
  const keyStart = /** @type {BackEvent | undefined} */ (
    record.slice(index).find((r) => r.type === 'backstart')?.event);
  assert('按返回键的 backstart 没有边，swipeEdge 是 none', keyStart?.swipeEdge, 'none');
  assert('按返回键的 backstart 的 progress 是 0', keyStart?.progress, 0);
  assert('按返回键的 backstart 没有手指，touchX、touchY 是 null',
         JSON.stringify([keyStart?.touchX, keyStart?.touchY]), '[null,null]');
  assert('按返回键没有 backprogress',
         record.slice(index).some((r) => r.type === 'backprogress'), false);

  // ===== Back: swipe in from the left edge and release =====
  index = record.length;
  const started = next('backstart', 15000);
  pending = next('back', 15000);
  console.log('[acceptance] backswipe commit');
  e = await started;
  assert('从边缘滑，来了 backstart', e !== null, true);
  if (e !== null) {
    const b = /** @type {BackEvent} */ (e);
    console.log('  实测：backstart 的 touchX = ' + b.touchX + '，touchY = ' + b.touchY + '（dp），屏幕 ' +
                config.screenWidth + '×' + config.screenHeight + ' dp');
    assert('backstart 是 BackEvent', b.constructor === BackEvent, true);
    assert('backstart 不可取消', b.cancelable, false);
    assert('backstart 的 target 是页面', b.target === activity, true);
    assert('从左边缘滑，swipeEdge 是 left', b.swipeEdge, 'left');
    assert('backstart 的 progress 在 0 到 1 之间', b.progress >= 0 && b.progress <= 1, true);
    assert('backstart 的 touchX 是 dp：在屏幕的宽度里',
           typeof b.touchX === 'number' && b.touchX >= 0 && b.touchX <= screenWidth, true);
    // The finger is at half the screen height (pixels). Given in pixels it would be larger than the
    // screen's height in dp
    assert('backstart 的 touchY 是 dp：在屏幕高度的 30% 到 70% 之间',
           typeof b.touchY === 'number' && b.touchY > screenHeight * 0.3 &&
           b.touchY < screenHeight * 0.7, true);
  }
  e = await pending;
  assert('滑过去松手，来了 back', e !== null, true);
  const progresses = record.slice(index).filter((r) => r.type === 'backprogress')
    .map((r) => /** @type {BackEvent} */ (r.event));
  assert('滑动中来了 backprogress', progresses.length > 0, true);
  assert('backprogress 都是 BackEvent',
         progresses.every((p) => p.constructor === BackEvent && p.cancelable === false), true);
  assert('backprogress 的 progress 都在 0 到 1 之间',
         progresses.every((p) => p.progress >= 0 && p.progress <= 1), true);
  assert('backprogress 的 touchX、touchY 都是 dp（在屏幕里）',
         progresses.every((p) => typeof p.touchX === 'number' && typeof p.touchY === 'number' &&
                                 p.touchX <= screenWidth && p.touchY <= screenHeight), true);
  const last = progresses[progresses.length - 1];
  console.log('  实测：backprogress ' + progresses.length + ' 个，progress 从 ' +
              (progresses[0]?.progress ?? '-') + ' 到 ' + (last?.progress ?? '-') +
              '，最后一个的 touchX = ' + (last?.touchX ?? '-'));
  assert('滑过去松手的顺序是 backstart、back', typesSince(index, activity).join(','), 'backstart,back');

  // ===== Back: swipe out and back again, then release =====
  // Wait for the system animation of the previous back to finish before swiping: in full suite runs
  // this one was occasionally recognized as a back too
  await sleep(1000);
  index = record.length;
  pending = next('backcancel', 15000);
  console.log('[acceptance] backswipe cancel');
  e = await pending;
  assert('滑回边缘松手，来了 backcancel', e !== null, true);
  assert('backcancel 是普通的 Event', e?.constructor === Event, true);
  assert('backcancel 不可取消', e?.cancelable, false);
  await sleep(500);
  assert('滑回边缘松手的顺序是 backstart、backcancel，没有 back',
         typesSince(index, activity).join(','), 'backstart,backcancel');

  // ===== Opened by a link while running: openurl on application, carrying which activity =====
  let openURLOnActivity = 0;
  activity.addEventListener('openurl', () => { openURLOnActivity++; });
  const url = 'nacre-test://hello/path?x=1&y=2';
  index = record.length;
  pending = next('openurl', 10000);
  console.log('[acceptance] open ' + url);
  e = await pending;
  assert('运行中被链接打开，来了 openurl', e !== null, true);
  if (e !== null) {
    const o = /** @type {OpenURLEvent} */ (e);
    assert('openurl 是 OpenURLEvent', o.constructor === OpenURLEvent, true);
    assert('openurl 的 url 原样', o.url, url);
    assert('openurl 不可取消', o.cancelable, false);
    assert('openurl 的 target 是 application', o.target === application, true);
    assert('openurl 的 activity 是收到链接的页面', o.activity === activity, true);
  }
  await sleep(500);
  assert('openurl 只来了一个', record.slice(index).filter((r) => r.type === 'openurl').length, 1);
  assert('页面上订的 openurl 收不到（当自定义事件）', openURLOnActivity, 0);

  // ===== Configuration change: switch to dark mode and back =====
  const nightBefore = config.isNightModeActive;
  const fgCountBeforeNight = record.filter((r) => r.type === 'foreground' || r.type === 'background').length;
  pending = next('configurationchange', 10000);
  console.log('[acceptance] night ' + (nightBefore ? 'no' : 'yes'));
  e = await pending;
  assert('切深色模式，来了 configurationchange', e !== null, true);
  assert('configurationchange 是普通的 Event', e?.constructor === Event, true);
  assert('configurationchange 不可取消', e?.cancelable, false);
  assert('configurationchange 的 target 是页面', e?.target === activity, true);
  assert('isNightModeActive 跟着变了', activity.configuration.isNightModeActive, !nightBefore);
  await sleep(1000);
  pending = next('configurationchange', 10000);
  console.log('[acceptance] night ' + (nightBefore ? 'yes' : 'no'));
  e = await pending;
  assert('切回来又来了 configurationchange', e !== null, true);
  assert('isNightModeActive 回到原来的值', activity.configuration.isNightModeActive, nightBefore);
  assert('切深色模式没有重建页面，lifecycleState 还是 resumed', activity.lifecycleState, 'resumed');
  assert('切深色模式不触发 foreground / background',
         record.filter((r) => r.type === 'foreground' || r.type === 'background').length, fgCountBeforeNight);

  // ===== Memory warning =====
  /**
   * Create a TextView, attach it once so native creates a stand-in, then detach it.
   * Returned inside a holder when `keep` is true so a listener can release it on trimmemory.
   * @param {Activity} page
   * @param {boolean} keep
   */
  function detachedViewProbe(page, keep) {
    let collected = false;
    const registry = new FinalizationRegistry(() => { collected = true; });
    /** @type {TextView | null} */
    let held = (() => {
      const v = new TextView();
      v.text = 'trimmemory-probe';
      if (page.contentView instanceof ViewGroup) {
        page.contentView.addView(v);
        page.contentView.removeView(v);
      } else {
        const prev = page.contentView;
        const box = new FrameLayout();
        page.contentView = box;
        box.addView(v);
        box.removeView(v);
        page.contentView = prev;
      }
      registry.register(v, 'probe');
      return v;
    })();
    const ref = new WeakRef(held);
    if (!keep) held = null;
    return {
      registry,
      isCollected: () => collected,
      deref: () => ref.deref(),
      release: () => { held = null; },
    };
  }

  const droppedInListener = detachedViewProbe(activity, true);
  await sleep(50);
  pending = next('trimmemory', 10000);
  application.addEventListener('trimmemory', () => {
    droppedInListener.release();
  }, { once: true });
  console.log('[acceptance] trim-memory RUNNING_LOW');
  e = await pending;
  assert('发 RUNNING_LOW，application 上来了 trimmemory', e !== null, true);
  if (e !== null) {
    const t = /** @type {TrimMemoryEvent} */ (e);
    assert('trimmemory 是 TrimMemoryEvent', t.constructor === TrimMemoryEvent, true);
    assert('trimmemory 的 level', t.level, 'runningLow');
    assert('trimmemory 不可取消', t.cancelable, false);
    assert('trimmemory 的 target 是 application', t.target === application, true);
  }
  await sleep(100);
  assert('trimmemory 监听器里释放的离屏视图，随即被主动 GC 回收',
         droppedInListener.isCollected() && droppedInListener.deref() === undefined, true);

  // Even without any JS trimmemory listener, memory pressure still triggers V8 collection.
  // Android rejects send-trim-memory at the same or lower level in the same process, so step up
  // from RUNNING_LOW (10) to RUNNING_CRITICAL (15, still below UI_HIDDEN=20 and COMPLETE=80).
  application.removeEventListener('trimmemory', recordTrimMemory);
  const unsubscribedProbe = detachedViewProbe(activity, false);
  await sleep(50);
  console.log('[acceptance] trim-memory RUNNING_CRITICAL');
  for (let i = 0; i < 50 && !unsubscribedProbe.isCollected(); i++) await sleep(200);
  application.addEventListener('trimmemory', recordTrimMemory);
  assert('未订阅 trimmemory 时发 RUNNING_CRITICAL，离屏视图照样被主动 GC 回收',
         unsubscribedProbe.isCollected() && unsubscribedProbe.deref() === undefined, true);

  // ===== openURL opens a browser: leave the App, then return =====
  activity.handlesBack = false;
  index = record.length;
  const stopped = next('stop', 15000);
  const bgEvent = next('background', 15000);
  const trimmed = next('trimmemory', 15000);
  const opened = await application.openURL('https://example.com');
  assert('openURL 打开网址兑现为 true', opened, true);
  e = await stopped;
  assert('浏览器盖住 App，来了 stop', e !== null, true);
  assert('离开时依次来了 pause、stop', lifecycleSince(index, activity), 'pause,stop');
  assert('stop 之后 lifecycleState 是 created', activity.lifecycleState, 'created');
  const bg = await bgEvent;
  assert('App 退到后台，来了 background', bg !== null && bg.target === application && !bg.cancelable, true);
  assert('退到后台后 isForeground 是 false', /** @type {any} */ (application).isForeground, false);
  e = await trimmed;
  assert('界面全看不见了，来了 trimmemory', e !== null, true);
  assert('这时的 level 是 uiHidden', /** @type {TrimMemoryEvent | null} */ (e)?.level, 'uiHidden');
  index = record.length;
  const resumed = next('resume', 15000);
  const fgBack = next('foreground', 15000);
  console.log('[acceptance] relaunch');
  e = await resumed;
  assert('切回 App，来了 resume', e !== null, true);
  assert('切回时依次来了 start、resume', lifecycleSince(index, activity), 'start,resume');
  assert('切回之后 lifecycleState 是 resumed', activity.lifecycleState, 'resumed');
  assert('切回前台，来了 foreground', (await fgBack) !== null, true);
  assert('切回前台后 isForeground 恢复 true', /** @type {any} */ (application).isForeground, true);
  assert('切回来不带网址，不发 openurl', record.slice(index).some((r) => r.type === 'openurl'), false);

  // ===== openSettings opens system app details settings page =====
  index = record.length;
  const settingsStop = next('stop', 15000);
  const settingsBg = next('background', 15000);
  const openedSettings = await /** @type {any} */ (application).openSettings();
  assert('openSettings 打开应用设置页兑现为 true', openedSettings, true);
  assert('打开设置页后收到 stop 和 background', (await settingsStop) !== null && (await settingsBg) !== null, true);
  const backFromSettings = next('foreground', 15000);
  const resumedFromSettings = next('resume', 15000);
  console.log('[acceptance] relaunch');
  assert('从设置页切回 App：收到 foreground 和 resume',
         (await backFromSettings) !== null && (await resumedFromSettings) !== null, true);

  // ===== All activities closed: memory warnings still arrive, package info can still be read =====
  // Below we check that "an openurl subscribed only in the activitycreate listener is received", so
  // first make sure application has no openurl listener
  application.removeEventListener('openurl', recordOpenURL);
  const destroyed = nextApplicationEvent('activitydestroy', 15000, (ev) => ev);
  console.log('[acceptance] key back');
  assert('不接返回时按返回键，页面结束了（来了 activitydestroy）', (await destroyed) !== null, true);
  assert('结束的页面 lifecycleState 是 destroyed', activity.lifecycleState, 'destroyed');
  assert('这时一个页面都没有', application.activities.length, 0);
  pending = next('trimmemory', 15000, (r) => /** @type {TrimMemoryEvent} */ (r.event).level === 'complete');
  console.log('[acceptance] trim-memory COMPLETE');
  e = await pending;
  assert('没有页面时发 COMPLETE，application 上照样来了 trimmemory', e !== null, true);
  const trimEntry = record.find((r) => r.event === e);
  assert('派发那一刻一个页面都没有', trimEntry?.pages, 0);
  assert('没有页面时 packageName 照样读得到', application.packageName, 'com.test.test');
  assert('没有页面时 isForeground 是 false', /** @type {any} */ (application).isForeground, false);
  assert('没有页面时 openURL 不带参数照样抛 TypeError',
         thrown(() => /** @type {any} */ (application).openURL()), 'TypeError');

  // ===== Opened with a URL: openurl comes after the new activity is created, and the one
  // subscribed in the activitycreate listener receives it =====
  const coldURL = 'nacre-test://cold/start?from=link';
  /** @type {Promise<{ page: Activity, event: OpenURLEvent, count: () => number, beforeOpen: string } | null>} */
  const cold = new Promise((resolve) => {
    const timer = setTimeout(() => resolve(null), 15000);
    application.addEventListener('activitycreate', (ce) => {
      const page = /** @type {ActivityEvent} */ (ce).activity;
      const at = record.length;
      let count = 0;
      application.addEventListener('openurl', (oev) => {
        count++;
        if (count !== 1) return;
        clearTimeout(timer);
        resolve({
          page,
          event: /** @type {OpenURLEvent} */ (oev),
          count: () => count,
          // Which events this activity received before openurl
          beforeOpen: typesSince(at, page).join(','),
        });
      });
    }, { once: true });
  });
  console.log('[acceptance] open ' + coldURL);
  const c = await cold;
  assert('带着网址打开，新页面建好之后来了 openurl（activitycreate 里订的收得到）', c !== null, true);
  if (c === null) return;
  console.log('  实测：openurl 之前新页面收到了「' + c.beforeOpen + '」');
  assert('新页面的 openurl 是 OpenURLEvent', c.event.constructor === OpenURLEvent, true);
  assert('新页面的 openurl 的 url 原样', c.event.url, coldURL);
  assert('新页面的 openurl 的 activity 是新页面', c.event.activity === c.page, true);
  assert('新页面的 openurl 的 target 是 application', c.event.target === application, true);
  assert('新页面的 openurl 不可取消', c.event.cancelable, false);
  ctx.activity = c.page;
  await sleep(1000);
  assert('新页面的 openurl 只来了一个', c.count(), 1);
  assert('新页面照样来了 start、resume', lifecycleSince(0, c.page), 'start,resume');
}
