// Runtime permissions: application.checkSelfPermission(), activity.requestPermissions(),
// activity.shouldShowRequestPermissionRationale().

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
function thrownMessage(fn) {
  try {
    fn();
    return '没抛';
  } catch (err) {
    return err instanceof Error ? err.message : String(err);
  }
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

/** @param {Promise<unknown>} p @param {number} ms */
function outcome(p, ms) {
  return new Promise((resolve) => {
    const timer = setTimeout(() => resolve('超时'), ms);
    p.then(
      (value) => { clearTimeout(timer); resolve(JSON.stringify(value)); },
      (err) => { clearTimeout(timer); resolve('拒绝 ' + (err instanceof Error ? err.name : String(err))); },
    );
  });
}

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

const CAMERA = 'android.permission.CAMERA';
const AUDIO = 'android.permission.RECORD_AUDIO';
const INTERNET = 'android.permission.INTERNET';
const UNDECLARED = 'android.permission.READ_CALENDAR';

/** @param {import('../main.js').StepContext} ctx */
export async function stepPermissions(ctx) {
  const { assert } = ctx;
  console.log('— 运行时权限 —');
  const activity = ctx.activity;
  if (!activity) {
    assert('有页面', false, true);
    return;
  }

  assert('checkSelfPermission 是 application 上的方法', typeof application.checkSelfPermission, 'function');
  assert('页面上没有 checkSelfPermission', 'checkSelfPermission' in activity, false);
  assert('相机一开始是 denied', application.checkSelfPermission(CAMERA), 'denied');
  assert('录音一开始是 denied', application.checkSelfPermission(AUDIO), 'denied');
  assert('联网装上就有，是 granted', application.checkSelfPermission(INTERNET), 'granted');
  assert('没声明的是 denied', application.checkSelfPermission(UNDECLARED), 'denied');
  assert('系统里没有的是 denied', application.checkSelfPermission('com.example.permission.NOTHING'), 'denied');
  assert('checkSelfPermission 的参数按字符串转',
         application.checkSelfPermission(/** @type {any} */ ({ toString: () => INTERNET })), 'granted');
  assert('checkSelfPermission 不带参数抛 TypeError',
         thrown(() => /** @type {any} */ (application).checkSelfPermission()), 'TypeError');
  assert('checkSelfPermission 给空串抛 TypeError', thrown(() => application.checkSelfPermission('')), 'TypeError');

  assert('没问过时 shouldShowRequestPermissionRationale 是 false',
         activity.shouldShowRequestPermissionRationale(CAMERA), false);
  assert('没声明的 shouldShowRequestPermissionRationale 是 false',
         activity.shouldShowRequestPermissionRationale(UNDECLARED), false);
  assert('shouldShowRequestPermissionRationale 不带参数抛 TypeError',
         thrown(() => /** @type {any} */ (activity).shouldShowRequestPermissionRationale()), 'TypeError');
  assert('shouldShowRequestPermissionRationale 给空串抛 TypeError',
         thrown(() => activity.shouldShowRequestPermissionRationale('')), 'TypeError');

  assert('requestPermissions 不带参数抛 TypeError',
         thrown(() => /** @type {any} */ (activity).requestPermissions()), 'TypeError');
  assert('requestPermissions 给字符串（不是数组）抛 TypeError',
         thrown(() => activity.requestPermissions(/** @type {any} */ (CAMERA))), 'TypeError');
  assert('requestPermissions 给空数组抛 RangeError', thrown(() => activity.requestPermissions([])), 'RangeError');
  assert('requestPermissions 给没声明的抛 TypeError',
         thrown(() => activity.requestPermissions([UNDECLARED])), 'TypeError');
  const undeclared = thrownMessage(() => activity.requestPermissions([UNDECLARED]));
  assert('没声明的报错说了是哪个', undeclared.includes('"' + UNDECLARED + '"'), true);
  assert('没声明的报错说了去 nacre.config.json 的 permissions 里加',
         undeclared.includes('"permissions" in nacre.config.json'), true);
  assert('没声明的报错列出了声明了的', undeclared.includes(CAMERA) && undeclared.includes(AUDIO), true);
  assert('有一个没声明的，整次都抛 TypeError',
         thrown(() => activity.requestPermissions([CAMERA, UNDECLARED])), 'TypeError');
  assert('抛了之后什么都没问（shouldShowRequestPermissionRationale 还是 false）',
         activity.shouldShowRequestPermissionRationale(CAMERA), false);

  const already = activity.requestPermissions([INTERNET, INTERNET]);
  assert('requestPermissions 返回 Promise', already instanceof Promise, true);
  assert('已经有的直接兑现，重复的合成一个键', await outcome(already, 5000), '{"android.permission.INTERNET":"granted"}');
  assert('收别的可迭代对象（Set）',
         await outcome(activity.requestPermissions(new Set([INTERNET])), 5000), '{"android.permission.INTERNET":"granted"}');

  const first = activity.requestPermissions([CAMERA]);
  assert('还在等结果时再申请抛 InvalidStateError', thrown(() => activity.requestPermissions([AUDIO])), 'InvalidStateError');
  assert('弹出系统的对话框之后页面失去焦点', await waitFor(() => activity.hasWindowFocus === false, 10000), true);
  request('permission deny');
  assert('点了不允许兑现 denied', await outcome(first, 20000), '{"android.permission.CAMERA":"denied"}');
  assert('拒绝之后 checkSelfPermission 还是 denied', application.checkSelfPermission(CAMERA), 'denied');
  assert('拒绝过一次之后 shouldShowRequestPermissionRationale 是 true',
         activity.shouldShowRequestPermissionRationale(CAMERA), true);

  await waitFor(() => activity.hasWindowFocus === true, 5000);
  const second = activity.requestPermissions([CAMERA, INTERNET]);
  assert('又弹出对话框', await waitFor(() => activity.hasWindowFocus === false, 10000), true);
  request('permission allow');
  assert('点了允许兑现 granted，键按申请的顺序', await outcome(second, 20000),
         '{"android.permission.CAMERA":"granted","android.permission.INTERNET":"granted"}');
  assert('允许之后 checkSelfPermission 是 granted', application.checkSelfPermission(CAMERA), 'granted');
  assert('有了之后 shouldShowRequestPermissionRationale 是 false',
         activity.shouldShowRequestPermissionRationale(CAMERA), false);
  await waitFor(() => activity.hasWindowFocus === true, 5000);

  const destroyed = nextApplicationEvent('activitydestroy', 10000);
  const pending = activity.requestPermissions([AUDIO]);
  assert('录音的对话框弹出来了', await waitFor(() => activity.hasWindowFocus === false, 10000), true);
  activity.finish();
  assert('等结果时页面销毁，拒绝成 AbortError', await outcome(pending, 10000), '拒绝 AbortError');
  assert('finish 之后来了 activitydestroy', (await destroyed)?.activity === activity, true);
  assert('销毁之后 requestPermissions 抛 InvalidStateError',
         thrown(() => activity.requestPermissions([CAMERA])), 'InvalidStateError');
  assert('销毁之后 shouldShowRequestPermissionRationale 抛 InvalidStateError',
         thrown(() => activity.shouldShowRequestPermissionRationale(CAMERA)), 'InvalidStateError');
  assert('销毁之后 checkSelfPermission 照常', application.checkSelfPermission(CAMERA), 'granted');

  request('key back');
  await sleep(1500);
  const created = nextApplicationEvent('activitycreate', 15000);
  request('relaunch');
  const next = (await created)?.activity ?? null;
  assert('再打开得到新页面', next !== null && next !== activity, true);
  if (next === null) return;
  ctx.activity = next;
  assert('对话框没答，录音还是 denied', application.checkSelfPermission(AUDIO), 'denied');

  request('grant-permission ' + AUDIO);
  assert('在外面授予之后再读是 granted',
         await waitFor(() => application.checkSelfPermission(AUDIO) === 'granted', 10000), true);
  assert('都有了，新页面上申请直接兑现',
         await outcome(next.requestPermissions([AUDIO, CAMERA]), 5000),
         '{"android.permission.RECORD_AUDIO":"granted","android.permission.CAMERA":"granted"}');
}
