// Toast: a short line of text the system shows on top of every App for a few seconds.
import { TEST_SERVER_ORIGIN } from '../../../acceptance/src/test-server-config.js';

const PACKAGE = 'com.test.test';

/** @param {() => unknown} fn */
function thrown(fn) {
  try {
    fn();
    return '没抛';
  } catch (err) {
    return err instanceof Error ? err.name + ': ' + err.message : typeof err;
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

/** @returns {Promise<{ text: string, duration: number }[]>} */
async function systemToasts() {
  const res = await fetch(TEST_SERVER_ORIGIN + '/toasts?package=' + PACKAGE);
  const body = await res.json();
  if (!res.ok) throw new Error('/toasts: ' + body.error);
  return body.toasts;
}

/** @param {Toast} toast */
function watch(toast) {
  /** @type {{ show: { event: Event, at: number }[], close: { event: Event, at: number }[] }} */
  const seen = { show: [], close: [] };
  toast.addEventListener('show', (e) => { seen.show.push({ event: e, at: performance.now() }); });
  toast.addEventListener('close', (e) => { seen.close.push({ event: e, at: performance.now() }); });
  return seen;
}

/** @param {WeakRef<object>} ref */
async function collected(ref) {
  for (let round = 0; round < 20; round++) {
    await sleep(0);
    for (let i = 0; i < 24; i++) new Uint8Array(4 << 20);
    /** @type {object[]} */
    let junk = [];
    for (let i = 0; i < 200000; i++) junk.push({ i, s: 'x'.repeat(16) + i });
    junk = [];
    await sleep(50);
    if (ref.deref() === undefined) return true;
  }
  return false;
}

/** @param {import("../main.js").StepContext} ctx */
export async function stepToast(ctx) {
  const { assert, activity } = ctx;
  console.log('--- Toast ---');

  const t = new Toast({ text: 'Nacre 验收：短' });
  assert('Toast 是 EventTarget', t instanceof EventTarget, true);
  assert('Toast 不是视图', t instanceof View, false);
  assert('text 读回写进去的值', t.text, 'Nacre 验收：短');
  assert('duration 不写是 short', t.duration, 'short');
  assert('构造时给 duration', new Toast({ text: 'x', duration: 'long' }).duration, 'long');
  assert('duration 是 undefined 当成没写', new Toast({ text: 'x', duration: undefined }).duration, 'short');
  // @ts-expect-error text is converted with String()
  assert('text 照 String() 转', new Toast({ text: 42 }).text, '42');
  // @ts-expect-error null gives the empty string
  assert('text 是 null 得到空串', new Toast({ text: null }).text, '');
  assert('options 是 null 时缺 text', thrown(() => new Toast(/** @type {any} */ (null))),
         "TypeError: Failed to construct 'Toast': required member text is undefined.");
  // @ts-expect-error options required
  assert('不传参数', thrown(() => new Toast()),
         "TypeError: Failed to construct 'Toast': 1 argument required, but only 0 present.");
  // @ts-expect-error options must be an object
  assert('参数不是对象', thrown(() => new Toast(5)),
         "TypeError: Failed to construct 'Toast': parameter 1 is not of type 'object'.");
  // @ts-expect-error text required
  assert('没有 text', thrown(() => new Toast({})),
         "TypeError: Failed to construct 'Toast': required member text is undefined.");
  // @ts-expect-error duration enum
  assert('构造时 duration 写错', thrown(() => new Toast({ text: 'x', duration: 'medium' })),
         "TypeError: Failed to construct 'Toast': duration has no value \"medium\"; expected one of: short / long");
  assert('不用 new 调抛 TypeError', thrown(() => /** @type {any} */ (Toast)({ text: 'x' })).startsWith('TypeError'), true);

  const p = new Toast({ text: 'x' });
  // @ts-expect-error text setter coercion
  p.text = 5;
  assert('写 text：照 String() 转', p.text, '5');
  // @ts-expect-error text setter coercion
  p.text = null;
  assert('写 text = null：空串', p.text, '');
  // @ts-expect-error text setter coercion
  p.text = undefined;
  assert('写 text = undefined：空串', p.text, '');
  p.duration = 'long';
  assert('写 duration', p.duration, 'long');
  assert('duration 写错：打警告',
         // @ts-expect-error duration enum
         warnings(() => { p.duration = 'medium'; }),
         '[Nacre] duration has no value "medium"; expected one of: short / long, ignored');
  assert('duration 写错：值不变', p.duration, 'long');
  assert('duration 写 null：打警告',
         // @ts-expect-error duration enum
         warnings(() => { p.duration = null; }),
         '[Nacre] duration has no value "null"; expected one of: short / long, ignored');
  assert('duration 写 null：值不变', p.duration, 'long');

  for (const name of ['setView', 'getView', 'view', 'setGravity', 'getGravity', 'gravity', 'getXOffset',
                      'getYOffset', 'setMargin', 'getHorizontalMargin', 'getVerticalMargin',
                      'horizontalMargin', 'verticalMargin', 'addCallback', 'removeCallback',
                      'setText', 'setDuration', 'getDuration']) {
    assert('没有 ' + name, name in p, false);
  }
  for (const name of ['makeText', 'LENGTH_SHORT', 'LENGTH_LONG']) {
    assert('没有 Toast.' + name, name in Toast, false);
  }

  assert('show() 的 this 不是 Toast', thrown(() => Toast.prototype.show.call({})).startsWith('TypeError'), true);
  assert('cancel() 的 this 不是 Toast', thrown(() => Toast.prototype.cancel.call({})).startsWith('TypeError'), true);
  assert('读 text 的 this 不是 Toast',
         thrown(() => /** @type {PropertyDescriptor} */ (Object.getOwnPropertyDescriptor(Toast.prototype, 'text')).get?.call({})).startsWith('TypeError'),
         true);

  class Notice extends Toast {
    /** @param {string} text */
    constructor(text) { super({ text, duration: 'long' }); }
  }
  const notice = new Notice('子类');
  assert('子类：是 Toast', notice instanceof Toast, true);
  assert('子类：text', notice.text, '子类');
  assert('子类：duration', notice.duration, 'long');

  assert('还没 show() 就 cancel()：不抛', thrown(() => new Toast({ text: 'x' }).cancel()), '没抛');

  if (activity === undefined) {
    assert('有页面', false, true);
    return;
  }
  const label = new TextView(activity);
  label.text = 'Toast';
  activity.setContentView(label);

  const seen = watch(t);
  t.show();
  assert('show() 之后 5 秒内收到 show', await waitFor(() => seen.show.length > 0, 5000), true);
  const shown = seen.show[0];
  if (shown !== undefined) {
    assert('show 是普通的 Event', shown.event.constructor === Event, true);
    assert('show 不可取消', shown.event.cancelable, false);
    assert('show 发在这个 Toast 上', shown.event.target === t, true);
  }
  const queue = await systemToasts();
  assert('系统收到的文字', queue[0]?.text, 'Nacre 验收：短');
  assert('系统收到的时长：LENGTH_SHORT', queue[0]?.duration, 0);
  t.text = 'Nacre 验收：长';
  t.duration = 'long';
  const after = await systemToasts();
  assert('显示中改 text：正在显示的不变', after[0]?.text, 'Nacre 验收：短');
  assert('显示中改 duration：正在显示的不变', after[0]?.duration, 0);
  assert('short：6 秒内收到 close', await waitFor(() => seen.close.length > 0, 6000), true);
  const closed = seen.close[0];
  if (closed !== undefined) {
    assert('close 是普通的 Event', closed.event.constructor === Event, true);
    assert('close 不可取消', closed.event.cancelable, false);
    assert('close 发在这个 Toast 上', closed.event.target === t, true);
  }
  if (shown !== undefined && closed !== undefined) {
    const ms = closed.at - shown.at;
    console.log('  short：show 到 close ' + Math.round(ms) + ' ms');
    assert('short：显示了 1.5 到 3.5 秒', ms >= 1500 && ms <= 3500, true);
  }
  assert('close 之后系统的队列里没有了', (await systemToasts()).length, 0);

  t.show();
  assert('同一个 Toast 再 show()：又收到 show', await waitFor(() => seen.show.length > 1, 5000), true);
  const again = await systemToasts();
  assert('再 show()：系统收到新的文字', again[0]?.text, 'Nacre 验收：长');
  assert('再 show()：系统收到的时长是 LENGTH_LONG', again[0]?.duration, 1);
  assert('long：8 秒内收到 close', await waitFor(() => seen.close.length > 1, 8000), true);
  const shown2 = seen.show[1];
  const closed2 = seen.close[1];
  if (shown2 !== undefined && closed2 !== undefined) {
    const ms = closed2.at - shown2.at;
    console.log('  long：show 到 close ' + Math.round(ms) + ' ms');
    assert('long：显示了 3 到 5.5 秒', ms >= 3000 && ms <= 5500, true);
  }

  const c = new Toast({ text: 'Nacre 验收：取消' });
  const cs = watch(c);
  c.show();
  c.show();
  assert('连着 show() 两次：收到 show', await waitFor(() => cs.show.length > 0, 5000), true);
  assert('连着 show() 两次：系统的队列里只有一个',
         (await systemToasts()).filter((x) => x.text === 'Nacre 验收：取消').length, 1);
  const canceledAt = performance.now();
  c.cancel();
  assert('显示中 cancel()：收到 close', await waitFor(() => cs.close.length > 0, 3000), true);
  const canceled = cs.close[0];
  if (canceled !== undefined) {
    const ms = canceled.at - canceledAt;
    console.log('  cancel() 到 close ' + Math.round(ms) + ' ms');
    assert('显示中 cancel()：1.5 秒内就关了', ms < 1500, true);
  }
  await sleep(1500);
  assert('连着 show() 两次：show 只来了一次', cs.show.length, 1);
  assert('显示中 cancel()：close 只来了一次', cs.close.length, 1);
  assert('cancel() 之后系统的队列里没有了', (await systemToasts()).length, 0);

  const first = new Toast({ text: 'Nacre 验收：排第一' });
  const second = new Toast({ text: 'Nacre 验收：排第二' });
  const fs = watch(first);
  const ss = watch(second);
  first.show();
  second.show();
  assert('排两个：第一个显示了', await waitFor(() => fs.show.length > 0, 5000), true);
  assert('排两个：系统的队列',
         (await systemToasts()).map((x) => x.text).join(','), 'Nacre 验收：排第一,Nacre 验收：排第二');
  second.cancel();
  assert('排着队的 cancel()：从系统的队列里拿掉了',
         (await systemToasts()).map((x) => x.text).join(','), 'Nacre 验收：排第一');
  first.cancel();
  assert('排两个：第一个关了', await waitFor(() => fs.close.length > 0, 3000), true);
  await sleep(1500);
  assert('排着队时 cancel()：不来 show', ss.show.length, 0);
  assert('排着队时 cancel()：不来 close', ss.close.length, 0);

  let heldClosed = false;
  const { heldRef, controlRef } = (() => {
    const held = new Toast({ text: 'Nacre 验收：没有变量', duration: 'long' });
    held.addEventListener('close', () => { heldClosed = true; });
    held.show();
    return { heldRef: new WeakRef(held), controlRef: new WeakRef(new Toast({ text: 'x' })) };
  })();
  if (!(await collected(controlRef))) console.log('  ! Toast：对照组没被回收，下面一条不算数');
  assert('JS 不拿着的 Toast：显示中还在', heldRef.deref() !== undefined, true);
  assert('JS 不拿着的 Toast：显示完也收得到 close', await waitFor(() => heldClosed, 8000), true);
  assert('关了之后运行时放手：被回收了', await collected(heldRef), true);

  const firstOfFive = new Toast({ text: 'Nacre 验收：第 1 个' });
  const ffs = watch(firstOfFive);
  firstOfFive.show();
  /** @type {Toast[]} */
  let waiting = [];
  for (let i = 2; i <= 5; i++) {
    const toast = new Toast({ text: 'Nacre 验收：第 ' + i + ' 个' });
    toast.show();
    waiting.push(toast);
  }
  const waitingRef = new WeakRef(/** @type {Toast} */ (waiting[0]));
  let refusedEvents = 0;
  const refusedRefs = (() => {
    const refused = new Toast({ text: 'Nacre 验收：第 6 个' });
    refused.addEventListener('show', () => { refusedEvents++; });
    refused.addEventListener('close', () => { refusedEvents++; });
    refused.show();
    return { refusedRef: new WeakRef(refused), controlRef: new WeakRef(new Toast({ text: 'x' })) };
  })();
  const { refusedRef } = refusedRefs;
  assert('排 6 个：系统的队列里只有前 5 个',
         (await systemToasts()).map((x) => x.text).join(','),
         [1, 2, 3, 4, 5].map((i) => 'Nacre 验收：第 ' + i + ' 个').join(','));
  assert('排 6 个：第一个显示了', await waitFor(() => ffs.show.length > 0, 5000), true);
  for (const toast of waiting) toast.cancel();
  waiting = [];
  firstOfFive.cancel();
  assert('排 6 个：第一个关了', await waitFor(() => ffs.close.length > 0, 3000), true);
  assert('排着队时 cancel() 的：运行时放手了', await collected(waitingRef), true);
  if (!(await collected(refusedRefs.controlRef))) console.log('  ! Toast：对照组没被回收，下面一条不算数');
  assert('被系统拒了的：后面还没有显示过别的，运行时还拿着', refusedRef.deref() !== undefined, true);
  const later = new Toast({ text: 'Nacre 验收：后来的' });
  const ls = watch(later);
  later.show();
  assert('后来的显示了', await waitFor(() => ls.show.length > 0, 5000), true);
  later.cancel();
  assert('后来的关了', await waitFor(() => ls.close.length > 0, 3000), true);
  assert('被系统拒了的：后面的显示了之后，运行时放手了', await collected(refusedRef), true);
  assert('被系统拒了的：两个事件都没来', refusedEvents, 0);

  activity.setContentView(new View(activity));
}
