// The clipboard: application.clipboardManager (ClipboardManager), ClipData and ClipDescription.

/** @param {() => unknown} fn */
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
 * @param {() => boolean} fn @param {number} ms
 */
async function waitFor(fn, ms) {
  const end = Date.now() + ms;
  while (Date.now() < end) {
    if (fn()) return true;
    await sleep(50);
  }
  return fn();
}

/**
 * @param {import('../main.js').StepContext} ctx
 */
export async function stepClipboard(ctx) {
  const { assert } = ctx;
  console.log('  --- 剪贴板 ---');
  /** @type {any} */
  const g = globalThis;
  assert('有 ClipboardManager、ClipData、ClipDescription 三个类',
         [g.ClipboardManager, g.ClipData, g.ClipDescription].every((c) => typeof c === 'function'), true);
  if (typeof g.ClipboardManager !== 'function' || typeof g.ClipData !== 'function') return;
  const cm = application.clipboardManager;
  assert('application.clipboardManager 是 ClipboardManager', cm instanceof ClipboardManager, true);
  assert('ClipboardManager 继承 EventTarget', cm instanceof EventTarget, true);
  assert('每次读到的是同一个对象', application.clipboardManager === cm, true);
  assert('new ClipboardManager() 抛 TypeError', thrown(() => new /** @type {any} */ (ClipboardManager)()), 'TypeError');
  assert('new ClipDescription() 抛 TypeError', thrown(() => new /** @type {any} */ (ClipDescription)()), 'TypeError');

  const plain = new ClipData({ label: '订单号', items: [{ text: 'A-1024' }] });
  assert('ClipData 是冻结的', Object.isFrozen(plain), true);
  assert('description 是 ClipDescription', plain.description instanceof ClipDescription, true);
  assert('label', plain.description.label, '订单号');
  assert('纯文字的 MIME 类型', plain.description.mimeTypes.join(','), 'text/plain');
  assert('items 是冻结的数组', Array.isArray(plain.items) && Object.isFrozen(plain.items), true);
  assert('一项的三个字段', JSON.stringify(plain.items[0]), '{"text":"A-1024","htmlText":null,"uri":null}');
  assert('项是冻结的', Object.isFrozen(plain.items[0]), true);
  assert('还没放上剪贴板：timestamp 是 null', plain.description.timestamp, null);
  assert('isSensitive 默认 false', plain.description.isSensitive, false);
  const html = new ClipData({ label: null, items: [{ text: '粗体', htmlText: '<b>粗体</b>' }] });
  assert('带 HTML 的 MIME 类型', html.description.mimeTypes.join(','), 'text/html');
  assert('label 可以是 null', html.description.label, null);
  const link = new ClipData({ items: [{ uri: 'https://example.com/a?b=1' }] });
  assert('网址的 MIME 类型', link.description.mimeTypes.join(','), 'text/uri-list');
  assert('不给 label 是 null', link.description.label, null);
  const mixed = new ClipData({ items: [{ text: '一' }, { text: '二', htmlText: '<i>二</i>' }, { uri: 'https://example.com/' }] });
  assert('几项的 MIME 类型按出现的顺序、不重复', mixed.description.mimeTypes.join(','), 'text/plain,text/html,text/uri-list');
  // @ts-expect-error Web IDL string conversion test
  const converted = new ClipData({ label: 5, items: [{ text: 42, htmlText: undefined }] });
  assert('label 和 text 照 Web IDL 转成字符串', converted.description.label + '|' + converted.items[0].text, '5|42');

  // @ts-expect-error invalid ClipData args
  assert('不带参数抛 TypeError', thrown(() => new ClipData()), 'TypeError');
  // @ts-expect-error invalid ClipData args
  assert('不给 items 抛 TypeError', thrown(() => new ClipData({ label: 'x' })), 'TypeError');
  // @ts-expect-error invalid ClipData args
  assert('items 不是数组抛 TypeError', thrown(() => new ClipData({ items: 'abc' })), 'TypeError');
  assert('items 是空数组抛 TypeError', thrown(() => new ClipData({ items: [] })), 'TypeError');
  assert('一项什么都没有抛 TypeError', thrown(() => new ClipData({ items: [{}] })), 'TypeError');
  assert('有 htmlText 没有 text 抛 TypeError', thrown(() => new ClipData({ items: [{ htmlText: '<b>x</b>' }] })), 'TypeError');
  // @ts-expect-error invalid ClipData args
  assert('项不是对象抛 TypeError', thrown(() => new ClipData({ items: ['x'] })), 'TypeError');
  assert('写 ClipData 的字段抛 TypeError', thrown(() => { /** @type {any} */ (plain).items = []; }), 'TypeError');

  for (const k of ['newPlainText', 'newHtmlText', 'newRawUri', 'newIntent']) {
    assert('不提供 ClipData.' + k, k in g.ClipData, false);
  }
  assert('不提供 addItem', 'addItem' in plain, false);
  assert('不提供 hasPrimaryClip()', 'hasPrimaryClip' in cm, false);
  assert('不提供 clearPrimaryClip()', 'clearPrimaryClip' in cm, false);

  const before = cm.primaryClip;
  let changes = 0;
  const onChange = () => { changes++; };
  cm.addEventListener('primaryclipchange', onChange);
  try {
    const start = Date.now();
    cm.primaryClip = plain;
    const read = cm.primaryClip;
    assert('读回来是 ClipData', read instanceof ClipData, true);
    assert('每次读到的是新的 ClipData', read !== plain && cm.primaryClip !== read, true);
    assert('读回 label', read?.description.label, '订单号');
    assert('读回文字', read?.items.map((i) => i.text).join(','), 'A-1024');
    assert('读回 MIME 类型', read?.description.mimeTypes.join(','), 'text/plain');
    const ts = read?.description.timestamp;
    assert('timestamp 是放上去的时刻（1970 年起的毫秒）',
           typeof ts === 'number' && ts >= start - 5000 && ts <= Date.now() + 5000, true);
    assert('isRemoteDevice 是 false', read?.description.isRemoteDevice, false);
    const v = Build.VERSION.SDK_INT;
    assert('isStyledText：12 起是布尔，11 上是 null', read?.description.isStyledText, v >= 31 ? false : null);
    const desc = cm.primaryClipDescription;
    assert('primaryClipDescription 不取内容就能读', desc instanceof ClipDescription, true);
    assert('primaryClipDescription 的 label', desc?.label, '订单号');
    assert('change 事件来了', await waitFor(() => changes >= 1, 2000), true);

    cm.primaryClip = html;
    const readHtml = cm.primaryClip;
    assert('读回 HTML 和它的纯文字', readHtml?.items[0].htmlText + '|' + readHtml?.items[0].text, '<b>粗体</b>|粗体');
    assert('读回 HTML 的 MIME 类型', readHtml?.description.mimeTypes.join(','), 'text/html');

    cm.primaryClip = mixed;
    const readMixed = cm.primaryClip;
    assert('几项按顺序读回', JSON.stringify(readMixed?.items.map((i) => i.text ?? i.uri)),
           JSON.stringify(['一', '二', 'https://example.com/']));

    cm.primaryClip = new ClipData({ label: '验证码', items: [{ text: '123456' }], isSensitive: true });
    assert('标成敏感的读回 isSensitive', cm.primaryClipDescription?.isSensitive, true);

    // @ts-expect-error invalid value
    assert('写字符串抛 TypeError', thrown(() => { cm.primaryClip = '123'; }), 'TypeError');
    // @ts-expect-error invalid value
    assert('写普通对象抛 TypeError', thrown(() => { cm.primaryClip = { items: [{ text: 'x' }] }; }), 'TypeError');
    assert('写错之后剪贴板不变', cm.primaryClip?.items[0].text, '123456');

    const beforeClear = changes;
    cm.primaryClip = null;
    assert('写 null 清空：primaryClip 是 null', cm.primaryClip, null);
    assert('清空之后 primaryClipDescription 是 null', cm.primaryClipDescription, null);
    assert('清空也发 change', await waitFor(() => changes > beforeClear, 2000), true);
    cm.primaryClip = plain;
    cm.primaryClip = undefined;
    assert('写 undefined 也是清空', cm.primaryClip, null);

    cm.removeEventListener('primaryclipchange', onChange);
    const afterRemove = changes;
    cm.primaryClip = plain;
    await sleep(500);
    assert('移除监听器之后不再收到', changes, afterRemove);
  } finally {
    cm.removeEventListener('primaryclipchange', onChange);
    cm.primaryClip = before;
  }
}
