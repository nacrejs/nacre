// The activity's window: orientation, secure window, brightness, split screen, window focus,
// recents screenshot, volume stream, reportFullyDrawn, keepScreenOn, finish/finishAndRemoveTask/moveTaskToBack.
import { TEST_SERVER_ORIGIN } from '../../../acceptance/src/test-server-config.js';

/** @param {() => unknown} fn */
function thrown(fn) {
  try {
    fn();
    return '没抛';
  } catch (err) {
    return err instanceof Error ? err.name : typeof err;
  }
}

/** @param {() => unknown} fn */
function warnings(fn) {
  const original = console.warn;
  /** @type {string[]} */
  const seen = [];
  console.warn = (/** @type {unknown} */ first) => { seen.push(String(first)); };
  try {
    fn();
  } finally {
    console.warn = original;
  }
  return seen.join(' | ');
}

/** @param {number} ms */
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

/** @param {() => boolean} fn @param {number} ms */
async function waitFor(fn, ms) {
  const end = Date.now() + ms;
  while (Date.now() < end) {
    if (fn()) return true;
    await sleep(50);
  }
  return fn();
}

/** @param {string} what */
const request = (what) => { console.log('[acceptance] ' + what); };

/** @param {string} type @param {number} ms */
function nextApplicationEvent(type, ms) {
  return new Promise((resolve) => {
    const timer = setTimeout(() => {
      application.removeEventListener(type, listener);
      resolve(null);
    }, ms);
    /** @param {Event} e */
    function listener(e) {
      clearTimeout(timer);
      application.removeEventListener(type, listener);
      resolve(/** @type {ActivityEvent} */ (e));
    }
    application.addEventListener(type, listener);
  });
}

async function centerPixel() {
  try {
    const res = await fetch(TEST_SERVER_ORIGIN + '/pixel?fx=0.5&fy=0.5');
    if (!res.ok) return null;
    const p = /** @type {{ r: number, g: number, b: number }} */ (await res.json());
    return [p.r, p.g, p.b].join(',');
  } catch {
    return null;
  }
}

/** @param {import('../main.js').StepContext} ctx */
export async function stepWindow(ctx) {
  const { assert } = ctx;
  const activity = ctx.activity;
  if (activity === undefined) return;
  /** @type {any} */
  const anyActivity = activity;
  console.log('  --- 窗口 ---');

  const page = new FrameLayout(activity);
  page.background = new ColorDrawable(Color.RED);
  activity.setContentView(page);
  await sleep(500);

  // ===== Orientation =====
  assert('requestedOrientation 默认 unspecified', activity.requestedOrientation, 'unspecified');
  assert('requestedOrientation 写错打警告',
         warnings(() => { anyActivity.requestedOrientation = 'sideways'; }) !== '', true);
  assert('写错值不变', activity.requestedOrientation, 'unspecified');
  activity.requestedOrientation = 'landscape';
  assert('写 landscape 读回', activity.requestedOrientation, 'landscape');
  assert('转成横屏', await waitFor(() => activity.configuration.orientation === 'landscape', 5000), true);
  activity.requestedOrientation = 'unspecified';
  assert('写回 unspecified 之后转回竖屏', await waitFor(() => activity.configuration.orientation === 'portrait', 5000), true);
  activity.requestedOrientation = 'sensorPortrait';
  assert('多个单词的名字读回', activity.requestedOrientation, 'sensorPortrait');
  activity.requestedOrientation = 'unspecified';
  await sleep(1500);

  // ===== Secure window =====
  assert('isSecure 默认 false', activity.isSecure, false);
  assert('不是安全窗口时截图看得到红色', await centerPixel(), '255,0,0');
  activity.isSecure = true;
  assert('isSecure 写 true 读回', activity.isSecure, true);
  await sleep(500);
  assert('安全窗口截图是黑的', await centerPixel(), '0,0,0');
  anyActivity.isSecure = 0;
  assert('isSecure 照 Web IDL 转成布尔', activity.isSecure, false);
  await sleep(500);
  assert('关掉之后截图又看得到红色', await centerPixel(), '255,0,0');

  // ===== Brightness =====
  assert('screenBrightness 默认 null（跟着系统）', activity.screenBrightness, null);
  activity.screenBrightness = 0.3;
  assert('screenBrightness 写 0.3 读回 0.3', activity.screenBrightness, 0.3);
  anyActivity.screenBrightness = '1';
  assert('screenBrightness 照 Web IDL 转成数', activity.screenBrightness, 1);
  assert('大于 1 抛 RangeError', thrown(() => { activity.screenBrightness = 1.5; }), 'RangeError');
  assert('小于 0 抛 RangeError', thrown(() => { activity.screenBrightness = -0.1; }), 'RangeError');
  assert('不是数抛 TypeError', thrown(() => { anyActivity.screenBrightness = 'abc'; }), 'TypeError');
  assert('写错值不变', activity.screenBrightness, 1);
  activity.screenBrightness = null;
  assert('写 null 跟着系统', activity.screenBrightness, null);
  activity.screenBrightness = 0;
  assert('0 是最暗', activity.screenBrightness, 0);
  activity.screenBrightness = undefined;
  assert('写 undefined 也是跟着系统', activity.screenBrightness, null);

  // ===== Keeping the screen on =====
  const free = new View(activity);
  assert('keepScreenOn 默认 false', free.keepScreenOn, false);
  // @ts-expect-error boolean conversion test
  free.keepScreenOn = 'yes';
  assert('keepScreenOn 照 Web IDL 转成布尔', free.keepScreenOn, true);
  page.addView(free);
  assert('挂上之后读回 true', free.keepScreenOn, true);
  free.keepScreenOn = false;
  assert('挂着写 false 读回', free.keepScreenOn, false);
  page.removeView(free);

  // ===== Split screen & focus =====
  assert('isInMultiWindowMode 默认 false', activity.isInMultiWindowMode, false);
  /** @type {string[]} */
  const focusLog = [];
  /** @type {Event[]} */
  const focusEvents = [];
  /** @param {Event} e */
  const onWindowFocus = (e) => {
    focusEvents.push(e);
    focusLog.push(e.type + ':' + activity.hasWindowFocus);
  };
  activity.addEventListener('blur', onWindowFocus);
  activity.addEventListener('focus', onWindowFocus);
  request('shade open');
  assert('拉下通知栏：来了 blur，这时 hasWindowFocus 是 false',
         await waitFor(() => focusLog.includes('blur:false'), 8000), true);
  request('shade close');
  assert('收起通知栏：来了 focus，这时 hasWindowFocus 是 true',
         await waitFor(() => focusLog.includes('focus:true'), 8000), true);
  assert('先 blur 后 focus，各一次', focusLog.join(','), 'blur:false,focus:true');
  assert('focus 和 blur 是普通的 Event', focusEvents.every((e) => Object.getPrototypeOf(e) === Event.prototype), true);
  assert('focus 和 blur 不能取消', focusEvents.every((e) => e.cancelable === false), true);
  activity.removeEventListener('blur', onWindowFocus);
  activity.removeEventListener('focus', onWindowFocus);

  // ===== Recents screenshot (Android 13+) =====
  assert('Android 13 起页面上有 recentsScreenshotEnabled', 'recentsScreenshotEnabled' in activity, Build.VERSION.SDK_INT >= 33);
  if ('recentsScreenshotEnabled' in activity) {
    assert('recentsScreenshotEnabled 默认 true', activity.recentsScreenshotEnabled, true);
    activity.recentsScreenshotEnabled = false;
    assert('recentsScreenshotEnabled 写 false 读回', activity.recentsScreenshotEnabled, false);
    anyActivity.recentsScreenshotEnabled = 1;
    assert('recentsScreenshotEnabled = 1 转成 true', activity.recentsScreenshotEnabled, true);
  }

  // ===== Volume control stream =====
  assert('volumeControlStream 默认 null（跟着系统）', activity.volumeControlStream, null);
  activity.volumeControlStream = 'music';
  assert('volumeControlStream 写 music 读回', activity.volumeControlStream, 'music');
  assert('volumeControlStream 写错：打警告',
         warnings(() => { anyActivity.volumeControlStream = 'loud'; }),
         '[Nacre] volumeControlStream has no value "loud"; expected one of: ' +
         ['voiceCall', 'system', 'ring', 'music', 'alarm', 'notification', 'dtmf', 'accessibility']
           .concat(Build.VERSION.SDK_INT >= 37 ? ['assistant'] : []).join(' / ') + ', ignored');
  assert('写错之后 volumeControlStream 不变', activity.volumeControlStream, 'music');
  activity.volumeControlStream = null;
  assert('volumeControlStream = null 回到跟着系统', activity.volumeControlStream, null);

  // ===== reportFullyDrawn / moveTaskToBack / finish / finishAndRemoveTask =====
  assert('reportFullyDrawn() 不抛，返回 undefined', activity.reportFullyDrawn(), undefined);

  assert('moveTaskToBack 的参数不是对象抛 TypeError', thrown(() => anyActivity.moveTaskToBack(true)), 'TypeError');
  const moved = activity.moveTaskToBack();
  assert('moveTaskToBack 返回 true', moved, true);
  assert('退到后台之后停下', await waitFor(() => activity.lifecycleState === 'created', 5000), true);
  request('relaunch');
  assert('再打开回到前台', await waitFor(() => activity.lifecycleState === 'resumed', 8000), true);
  assert('还是同一个页面', application.activities.includes(activity), true);

  activity.requestedOrientation = 'portrait';
  const destroyed = nextApplicationEvent('activitydestroy', 10000);
  activity.finish();
  const gone = await destroyed;
  assert('finish 之后来了 activitydestroy', gone?.activity === activity, true);
  assert('销毁之后 requestedOrientation 还读得到', activity.requestedOrientation, 'portrait');
  activity.requestedOrientation = 'landscape';
  assert('销毁之后 requestedOrientation 写了读回', activity.requestedOrientation, 'landscape');
  activity.screenBrightness = 0.5;
  assert('销毁之后 screenBrightness 写了读回', activity.screenBrightness, 0.5);
  assert('销毁之后 isInMultiWindowMode 还读得到', activity.isInMultiWindowMode, false);
  assert('销毁之后 finish 抛 InvalidStateError', thrown(() => activity.finish()), 'InvalidStateError');
  assert('销毁之后 moveTaskToBack 抛 InvalidStateError', thrown(() => activity.moveTaskToBack()), 'InvalidStateError');
  assert('销毁之后 hasWindowFocus 是 false', activity.hasWindowFocus, false);
  activity.volumeControlStream = 'alarm';
  assert('销毁之后 volumeControlStream 写了读回', activity.volumeControlStream, 'alarm');
  if ('recentsScreenshotEnabled' in activity) {
    activity.recentsScreenshotEnabled = false;
    assert('销毁之后 recentsScreenshotEnabled 写了读回', activity.recentsScreenshotEnabled, false);
  }
  assert('销毁之后 reportFullyDrawn 抛 InvalidStateError', thrown(() => activity.reportFullyDrawn()), 'InvalidStateError');

  const reopen = async () => {
    const created = nextApplicationEvent('activitycreate', 15000);
    request('relaunch');
    const e = await created;
    return e === null ? null : e.activity;
  };
  const second = await reopen();
  assert('再打开得到新页面', second !== null && second !== activity, true);
  if (second === null) return;
  ctx.activity = second;
  assert('新页面的 requestedOrientation 是 unspecified', second.requestedOrientation, 'unspecified');

  const removed = nextApplicationEvent('activitydestroy', 10000);
  second.finishAndRemoveTask();
  assert('finishAndRemoveTask 之后来了 activitydestroy', (await removed)?.activity === second, true);
  const third = await reopen();
  assert('再打开得到新页面', third !== null && third !== second, true);
  if (third !== null) ctx.activity = third;
}
