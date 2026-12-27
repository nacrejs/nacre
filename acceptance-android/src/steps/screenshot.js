// Screenshot detection (Android 14 and later): the activity's screenshot event.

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

/** @param {import("../main.js").StepContext} ctx */
export async function stepScreenshot(ctx) {
  const { assert, activity } = ctx;
  console.log('--- 截屏检测 ---');
  if (activity === undefined) {
    assert('有页面', false, true);
    return;
  }
  if (Build.VERSION.SDK_INT < 34) {
    console.log('  （Android 13 及以下没有截屏检测，跳过）');
    return;
  }

  const label = new TextView(activity);
  label.text = '截屏检测';
  activity.setContentView(label);

  /** @type {Event[]} */
  const seen = [];
  /** @param {Event} e */
  const first = (e) => { seen.push(e); };
  assert('声明了权限，订的时候没有警告', warnings(() => activity.addEventListener('screenshot', first)), '');
  request('key sysrq');
  assert('5 秒内收到 screenshot', await waitFor(() => seen.length > 0, 5000), true);
  const e = seen[0];
  if (e !== undefined) {
    assert('screenshot 是普通的 Event', e.constructor === Event, true);
    assert('screenshot 不可取消', e.cancelable, false);
    assert('screenshot 发在页面上', e.target === activity, true);
  }
  activity.removeEventListener('screenshot', first);
  await sleep(4000);

  /** @type {Event[]} */
  const again = [];
  activity.addEventListener('screenshot', (/** @type {Event} */ ev) => { again.push(ev); }, { once: true });
  request('key sysrq');
  assert('拿掉再订，又收得到', await waitFor(() => again.length > 0, 5000), true);
  assert('拿掉的那个监听器没再收到', seen.length, 1);
  await sleep(4000);
  activity.setContentView(new View(activity));
}
