// UIPasteboard beyond a single string: images, web addresses, colors, several items with any
// types, expiry, app-owned pasteboards, and pattern detection (with the DDMatch family it returns).
//
// Every read and write here happens on a pasteboard of this app's own (pasteboardWithUniqueName),
// written by the app and read back by the app. That way it runs on a real device too: it never
// touches what the user has on the system pasteboard, and since the content always comes from this
// app, the system's paste prompt never shows. The system pasteboard is only queried (name,
// isPersistent), which does not fetch its content.

/** @param {() => unknown} fn */
function thrown(fn) {
  try {
    fn();
    return '没抛';
  } catch (err) {
    return err instanceof Error ? err.name : String(err);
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

/** @param {unknown} p */
async function rejected(p) {
  if (!(p instanceof Promise)) return '不是 Promise';
  try {
    await p;
    return '兑现了';
  } catch (err) {
    return err instanceof Error ? err.name : String(err);
  }
}

/**
 * How many warnings a write logged
 * @param {() => void} fn
 */
function warnings(fn) {
  let count = 0;
  const original = console.warn;
  console.warn = () => { count++; };
  try {
    fn();
  } finally {
    console.warn = original;
  }
  return count;
}

/** @param {number} ms */
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

/** @param {Blob} blob */
async function bytesOf(blob) {
  return Array.from(new Uint8Array(await blob.arrayBuffer())).join(',');
}

/** Pixel width of an image: size is in points */
/** @param {UIImage} image */
const pixelWidth = (image) => Math.round(image.size.width * image.scale);

const TEXT = 'public.utf8-plain-text';

/** @param {import("../main.js").StepContext} ctx */
export function stepPasteboardItems(ctx) {
  return run(ctx.assert);
}

/** @param {import("../main.js").StepContext['assert']} assert */
async function run(assert) {
  console.log('--- UIPasteboard：图片、网址、颜色、多条内容、识别 ---');

  // ---- Not supported ----
  // NSItemProvider is not bound; items / setItems hold the same content. setPersistent: is
  // deprecated and has no effect since iOS 10
  const general = UIPasteboard.generalPasteboard;
  for (const name of ['itemProviders', 'setItemProviders', 'setObjects', 'setPersistent']) {
    assert('不支持的成员没有挂出来：' + name, name in general, false);
  }

  // ---- The system pasteboard: queries only ----
  assert('系统剪贴板的 name', general.name, 'com.apple.UIKit.pboard.general');
  assert('系统剪贴板 isPersistent', general.isPersistent, true);
  assert('isPersistent 只读', thrown(() => {
    // @ts-expect-error read-only
    general.isPersistent = false;
  }), 'TypeError');
  assert('name 只读', thrown(() => {
    // @ts-expect-error read-only
    general.name = 'x';
  }), 'TypeError');

  // ---- App-owned pasteboards ----
  const pb = UIPasteboard.pasteboardWithUniqueName();
  assert('pasteboardWithUniqueName 给 UIPasteboard', pb instanceof UIPasteboard, true);
  assert('它的 name 是非空字符串', typeof pb.name === 'string' && pb.name.length > 0, true);
  const other = UIPasteboard.pasteboardWithUniqueName();
  assert('两次 pasteboardWithUniqueName 名字不同', other.name !== pb.name, true);
  UIPasteboard.removePasteboardWithName(other.name);
  assert('按名字再取一次是同一个对象', UIPasteboard.pasteboardWithName(pb.name), pb);
  assert('App 自己的剪贴板 isPersistent', pb.isPersistent, true);

  const absent = 'nacre.test.absent.' + crypto.randomUUID();
  assert('不存在的名字、不带 create：null', UIPasteboard.pasteboardWithName(absent), null);
  assert('create: false 也是 null',
         UIPasteboard.pasteboardWithName(absent, { create: false }), null);
  const named = UIPasteboard.pasteboardWithName(absent, { create: true });
  assert('create: true 建出来', named instanceof UIPasteboard, true);
  assert('建出来的名字就是给的名字', named === null ? null : named.name, absent);
  if (named !== null) named.string = 'to be removed';
  UIPasteboard.removePasteboardWithName(absent);
  assert('removePasteboardWithName 之后按名字取不到',
         UIPasteboard.pasteboardWithName(absent), null);
  assert('pasteboardWithName 的名字按字符串转',
         // @ts-expect-error the type wants a string; the runtime converts
         UIPasteboard.pasteboardWithName(12345.5) === null, true);
  assert('不能 new', thrown(() => {
    // @ts-expect-error the constructor is private
    new UIPasteboard();
  }), 'TypeError');

  // ---- Empty ----
  assert('新剪贴板 numberOfItems 是 0', pb.numberOfItems, 0);
  assert('新剪贴板 items 是空数组', JSON.stringify(pb.items), '[]');
  assert('新剪贴板 pasteboardTypes 是空数组', JSON.stringify(pb.pasteboardTypes), '[]');
  assert('新剪贴板 string 是 null', pb.string, null);
  assert('新剪贴板 strings 是 null', pb.strings, null);
  assert('新剪贴板 URL 是 null', pb.URL, null);
  assert('新剪贴板 URLs 是 null', pb.URLs, null);
  assert('新剪贴板 image 是 null', pb.image, null);
  assert('新剪贴板 images 是 null', pb.images, null);
  assert('新剪贴板 color 是 null', pb.color, null);
  assert('新剪贴板 colors 是 null', pb.colors, null);
  assert('新剪贴板 hasStrings / hasURLs / hasImages / hasColors 都是 false',
         [pb.hasStrings, pb.hasURLs, pb.hasImages, pb.hasColors].join(), 'false,false,false,false');
  assert('numberOfItems 只读', thrown(() => {
    // @ts-expect-error read-only
    pb.numberOfItems = 3;
  }), 'TypeError');

  // ---- Several strings ----
  pb.strings = ['alpha', 'beta'];
  assert('strings：两条', pb.numberOfItems, 2);
  assert('strings 读回来', JSON.stringify(pb.strings), '["alpha","beta"]');
  assert('string 是第一条', pb.string, 'alpha');
  assert('hasStrings', pb.hasStrings, true);
  assert('pasteboardTypes 里有纯文本', pb.pasteboardTypes.includes(TEXT), true);
  // @ts-expect-error the type wants strings; the runtime converts
  pb.strings = [1, true];
  assert('strings 的元素按字符串转', JSON.stringify(pb.strings), '["1","true"]');
  assert('strings 写一个字符串：TypeError', thrown(() => {
    // @ts-expect-error not an array
    pb.strings = 'alpha';
  }), 'TypeError');
  pb.strings = null;
  assert('strings 写 null：清空', pb.numberOfItems, 0);

  // ---- Web addresses ----
  pb.URL = 'https://example.com/a?b=1';
  assert('URL 读回来是字符串', pb.URL, 'https://example.com/a?b=1');
  assert('写了 URL：hasURLs', pb.hasURLs, true);
  assert('写了 URL：一条', pb.numberOfItems, 1);
  assert('写了 URL：pasteboardTypes 里有 public.url', pb.pasteboardTypes.includes('public.url'), true);
  pb.URL = new URL('https://example.com/b');
  assert('URL 也收 URL 对象', pb.URL, 'https://example.com/b');
  const urlBefore = pb.URL;
  assert('URL 写不合法的地址：TypeError', thrown(() => { pb.URL = 'not a url'; }), 'TypeError');
  assert('写不合法的地址：原来的不动', pb.URL, urlBefore);
  pb.URLs = ['https://a.example/', new URL('https://b.example/x')];
  assert('URLs：两条', pb.numberOfItems, 2);
  assert('URLs 读回来', JSON.stringify(pb.URLs), '["https://a.example/","https://b.example/x"]');
  assert('URLs 里有不合法的：TypeError',
         thrown(() => { pb.URLs = ['https://a.example/', 'not a url']; }), 'TypeError');
  pb.URL = null;
  assert('URL 写 null：清空', pb.numberOfItems, 0);

  // ---- Images ----
  const dot = UIImage.imageNamed('JS/assets/dot');
  const frame = UIImage.imageNamed('JS/assets/frame');
  if (dot === null || frame === null) {
    console.log('  ✗ 测试图片没找到，图片这一段不跑');
  } else {
    pb.image = dot;
    const back = pb.image;
    assert('image 读回来是 UIImage', back instanceof UIImage, true);
    assert('image 读回来像素宽度一样', back === null ? null : pixelWidth(back), pixelWidth(dot));
    assert('写了图片：hasImages', pb.hasImages, true);
    assert('写了图片：一条', pb.numberOfItems, 1);
    pb.images = [dot, frame];
    const both = pb.images;
    assert('images：两条', pb.numberOfItems, 2);
    assert('images 读回来两张',
           both === null ? null : both.map(pixelWidth).join(), [dot, frame].map(pixelWidth).join());
    assert('image 写字符串：TypeError', thrown(() => {
      // @ts-expect-error not an image
      pb.image = 'JS/assets/dot';
    }), 'TypeError');
    assert('images 里有不是图片的：TypeError', thrown(() => {
      // @ts-expect-error not an image
      pb.images = [dot, 'x'];
    }), 'TypeError');
    pb.image = null;
    assert('image 写 null：清空', pb.numberOfItems, 0);
  }

  // ---- Colors ----
  const sky = UIColor.colorWithRed(0x33 / 255, { green: 0x66 / 255, blue: 0x99 / 255, alpha: 1 });
  pb.color = sky;
  assert('color 读回来是 UIColor', pb.color instanceof UIColor, true);
  assert('写了颜色：hasColors', pb.hasColors, true);
  pb.color = UIColor.redColor;
  assert('color 也收 UIColor', pb.color instanceof UIColor, true);
  assert('color 写错：抛 TypeError', thrown(() => {
    // @ts-expect-error colors must be UIColor
    pb.color = 'not-a-color';
  }), 'TypeError');
  assert('color 写错：原来的不动', pb.color instanceof UIColor, true);
  pb.colors = [UIColor.blueColor, UIColor.greenColor];
  assert('colors：两条', pb.numberOfItems, 2);
  assert('colors 读回来',
         pb.colors !== null && pb.colors.length === 2 &&
         pb.colors[0] instanceof UIColor && pb.colors[1] instanceof UIColor, true);
  assert('colors 里有写错的：抛 TypeError', thrown(() => {
    // @ts-expect-error colors must be UIColor
    pb.colors = [UIColor.blackColor, 'nope'];
  }), 'TypeError');
  assert('colors 里有写错的：整次不生效', pb.colors !== null && pb.colors.length, 2);
  pb.colors = null;
  assert('colors 写 null：清空', pb.numberOfItems, 0);

  // ---- Items: one value per JS type ----
  const when = new Date(1700000000123);
  const bytes = new Blob([Uint8Array.of(1, 2, 250)]);
  pb.items = [
    { [TEXT]: 'hello', 'public.html': '<b>hello</b>' },
    { 'com.example.number': 42, 'com.example.flag': true, 'com.example.date': when },
    { 'com.example.bytes': bytes },
    { 'com.example.plist': { a: 1, b: ['x', false], c: { d: new Date(86400000) } } },
    { 'public.url': new URL('https://example.com/item') },
  ];
  assert('items：五条', pb.numberOfItems, 5);
  const items = pb.items;
  assert('items 读回来是数组', Array.isArray(items) && items.length, 5);
  assert('第一条两种表示都在', [items[0][TEXT], items[0]['public.html']].join('|'),
         'hello|<b>hello</b>');
  assert('数读回来是 number', items[1]['com.example.number'], 42);
  assert('布尔读回来是 boolean', items[1]['com.example.flag'], true);
  const date = items[1]['com.example.date'];
  assert('Date 读回来是 Date', date instanceof Date, true);
  assert('Date 的毫秒数不变', date instanceof Date ? date.getTime() : null, when.getTime());
  const blob = items[2]['com.example.bytes'];
  assert('二进制读回来是 Blob', blob instanceof Blob, true);
  assert('Blob 的字节不变', blob instanceof Blob ? await bytesOf(blob) : null, '1,2,250');
  const plist = /** @type {any} */ (items[3]['com.example.plist']);
  assert('字典和数组原样读回', JSON.stringify([plist.a, plist.b]), '[1,["x",false]]');
  assert('字典里嵌的 Date 也是 Date', plist.c.d instanceof Date && plist.c.d.getTime(), 86400000);
  const url = items[4]['public.url'];
  assert('网址读回来是 URL 对象', url instanceof URL, true);
  assert('URL 对象的地址不变', url instanceof URL ? url.href : null, 'https://example.com/item');
  assert('写成条目的网址不在第一条时 URL 是 null', pb.URL, null);
  assert('写成条目的网址 URLs 读得到', JSON.stringify(pb.URLs), '["https://example.com/item"]');
  const savedItems = pb.items;
  pb.items = [{ 'public.url': new URL('https://example.com/item') }];
  assert('写成条目的网址在第一条时 URL 属性也读得到', pb.URL, 'https://example.com/item');
  pb.items = savedItems;
  assert('pasteboardTypes 是第一条的类型（含写入的表示）',
         ['public.html', TEXT].every((t) => pb.pasteboardTypes.includes(t)), true);

  // Images, colors and rich text in items
  if (dot !== null) {
    pb.items = [{ automatic: dot }];
    assert('automatic 键放图片：hasImages', pb.hasImages, true);
    assert('automatic 键不会读回来', 'automatic' in pb.items[0], false);
    pb.items = [{ 'public.png': dot }];
    const png = pb.items[0]['public.png'];
    console.log('  ◦ public.png 放 UIImage，读回来是 ' +
                (png === null || png === undefined ? String(png) : png.constructor.name));
    assert('public.png 放 UIImage：hasImages', pb.hasImages, true);
  }
  const red = UIColor.redColor;
  pb.items = [{ automatic: red }];
  assert('automatic 键放 UIColor：hasColors', pb.hasColors, true);
  assert('automatic 键放 UIColor：color 读得到', pb.color instanceof UIColor, true);
  const rich = new NSAttributedString('rich', { kern: 2 });
  pb.items = [{ automatic: rich }];
  console.log('  ◦ automatic 键放富文本，读回来的类型：' + pb.pasteboardTypes.join(', '));
  assert('automatic 键放富文本：至少一种类型', pb.pasteboardTypes.length > 0, true);
  pb.items = [{ automatic: new URL('https://example.com/auto') }];
  assert('automatic 键放 URL：URL 读得到', pb.URL, 'https://example.com/auto');

  // Errors in items
  assert('items 写不是数组：TypeError', thrown(() => {
    // @ts-expect-error not an array
    pb.items = { [TEXT]: 'x' };
  }), 'TypeError');
  assert('一条不是对象：TypeError', thrown(() => {
    // @ts-expect-error not an object
    pb.items = ['x'];
  }), 'TypeError');
  assert('值是函数：DataCloneError', thrown(() => {
    // @ts-expect-error not a value a pasteboard holds
    pb.items = [{ [TEXT]: () => 1 }];
  }), 'DataCloneError');
  assert('值是 null：DataCloneError', thrown(() => {
    // @ts-expect-error null is not a value a pasteboard holds
    pb.items = [{ [TEXT]: null }];
  }), 'DataCloneError');
  assert('值是 NaN：DataCloneError', thrown(() => { pb.items = [{ [TEXT]: NaN }]; }),
         'DataCloneError');
  assert('值是 Map：DataCloneError', thrown(() => {
    // @ts-expect-error not a value a pasteboard holds
    pb.items = [{ [TEXT]: new Map() }];
  }), 'DataCloneError');
  assert('字典里不能放图片：DataCloneError', thrown(() => {
    // @ts-expect-error images only go at the top of an item
    pb.items = [{ 'com.example.x': { image: red } }];
  }), 'DataCloneError');
  assert('报错带路径', thrownMessage(() => {
    // @ts-expect-error not a value a pasteboard holds
    pb.items = [{ [TEXT]: 'ok' }, { 'com.example.x': { a: [1, () => 1] } }];
  }).startsWith('items[1]["com.example.x"].a[1]'), true);
  const cyclic = /** @type {any} */ ({});
  cyclic.self = cyclic;
  assert('环：DataCloneError', thrown(() => { pb.items = [{ 'com.example.x': cyclic }]; }),
         'DataCloneError');
  assert('落单的代理项：DataCloneError', thrown(() => { pb.items = [{ [TEXT]: '\uD800' }]; }),
         'DataCloneError');
  assert('类型是空字符串：TypeError', thrown(() => { pb.items = [{ '': 'x' }]; }), 'TypeError');
  pb.items = [{ [TEXT]: 'kept', 'com.example.skip': undefined }];
  assert('值是 undefined 的键当没写', JSON.stringify(Object.keys(pb.items[0])), '["' + TEXT + '"]');
  pb.items = [];
  assert('items 写空数组：清空', pb.numberOfItems, 0);

  // ---- setItems / addItems ----
  pb.setItems([{ [TEXT]: 'one' }], { localOnly: true });
  assert('setItems 带 localOnly：内容在', pb.string, 'one');
  pb.setItems([{ [TEXT]: 'two' }], null);
  assert('setItems 的 options 给 null 当空对象', pb.string, 'two');
  pb.setItems([{ [TEXT]: 'three' }], { expirationDate: null });
  assert('setItems 的 expirationDate 给 null：不过期', pb.string, 'three');
  assert('expirationDate 不是 Date：TypeError', thrown(() => {
    // @ts-expect-error not a Date
    pb.setItems([{ [TEXT]: 'x' }], { expirationDate: Date.now() + 1000 });
  }), 'TypeError');
  pb.addItems([{ [TEXT]: 'four' }, { 'com.example.number': 4 }]);
  assert('addItems 加在后面', pb.numberOfItems, 3);
  assert('addItems 之后 strings', JSON.stringify(pb.strings), '["three","four"]');
  assert('addItems 收的不是数组：TypeError', thrown(() => {
    // @ts-expect-error not an array
    pb.addItems({ [TEXT]: 'x' });
  }), 'TypeError');

  // ---- Querying items ----
  // Now: 0 = text, 1 = text, 2 = number
  assert('itemSetWithPasteboardTypes', JSON.stringify(pb.itemSetWithPasteboardTypes([TEXT])), '[0,1]');
  assert('itemSetWithPasteboardTypes 没有的类型：null',
         pb.itemSetWithPasteboardTypes(['com.example.none']), null);
  const typesOf = pb.pasteboardTypesForItemSet([0, 2]);
  assert('pasteboardTypesForItemSet 给两条的类型',
         typesOf === null ? null : JSON.stringify(typesOf), JSON.stringify([[TEXT], ['com.example.number']]));
  const allTypes = pb.pasteboardTypesForItemSet(null);
  assert('pasteboardTypesForItemSet(null) 是全部', allTypes === null ? null : allTypes.length, 3);
  assert('containsPasteboardTypes：第一条', pb.containsPasteboardTypes([TEXT]), true);
  assert('containsPasteboardTypes：第一条没有', pb.containsPasteboardTypes(['com.example.number']), false);
  assert('containsPasteboardTypes 指定第三条',
         pb.containsPasteboardTypes(['com.example.number'], { inItemSet: [2] }), true);
  assert('containsPasteboardTypes 指定前两条',
         pb.containsPasteboardTypes([TEXT], { inItemSet: [0, 1] }), true);
  assert('valueForPasteboardType：第一条', pb.valueForPasteboardType(TEXT), 'three');
  assert('valueForPasteboardType 没有的类型：null', pb.valueForPasteboardType('com.example.none'), null);
  const values = pb.valuesForPasteboardType(TEXT, { inItemSet: [0, 1] });
  assert('valuesForPasteboardType', values === null ? null : JSON.stringify(values), '["three","four"]');
  const everyValue = pb.valuesForPasteboardType(TEXT);
  console.log('  ◦ valuesForPasteboardType 不给 inItemSet：' + JSON.stringify(everyValue));
  assert('下标超出：RangeError', thrown(() => pb.pasteboardTypesForItemSet([5])), 'RangeError');
  assert('下标是负数：RangeError', thrown(() => pb.valuesForPasteboardType(TEXT, { inItemSet: [-1] })),
         'RangeError');
  assert('下标不是数：TypeError', thrown(() => {
    // @ts-expect-error not numbers
    pb.pasteboardTypesForItemSet(['a']);
  }), 'TypeError');
  assert('下标集合不是数组：TypeError', thrown(() => {
    // @ts-expect-error not an array
    pb.pasteboardTypesForItemSet(1);
  }), 'TypeError');
  const truncated = pb.pasteboardTypesForItemSet([1.7]);
  assert('小数下标向零取整', truncated === null ? null : JSON.stringify(truncated), JSON.stringify([[TEXT]]));
  assert('类型列表不是数组：TypeError', thrown(() => {
    // @ts-expect-error not an array
    pb.containsPasteboardTypes(TEXT);
  }), 'TypeError');

  // ---- setValue / setData / dataForPasteboardType ----
  pb.setValue('by value', { forPasteboardType: TEXT });
  assert('setValue：一条', pb.numberOfItems, 1);
  assert('setValue 写文字', pb.string, 'by value');
  pb.setValue(7, { forPasteboardType: 'com.example.number' });
  assert('setValue 写数', pb.valueForPasteboardType('com.example.number'), 7);
  pb.setValue(new URL('https://example.com/value'), { forPasteboardType: 'public.url' });
  assert('setValue 写 URL', pb.URL, 'https://example.com/value');
  assert('setValue 不给类型：TypeError', thrown(() => {
    // @ts-expect-error forPasteboardType is required
    pb.setValue('x');
  }), 'TypeError');
  assert('setValue 写不能放的值：DataCloneError', thrown(() => {
    // @ts-expect-error not a value a pasteboard holds
    pb.setValue(Symbol('x'), { forPasteboardType: TEXT });
  }), 'DataCloneError');
  pb.setData(new Blob([Uint8Array.of(9, 8, 7)]), { forPasteboardType: 'com.example.bin' });
  const data = pb.dataForPasteboardType('com.example.bin');
  assert('setData / dataForPasteboardType：Blob', data instanceof Blob, true);
  assert('setData 的字节不变', data instanceof Blob ? await bytesOf(data) : null, '9,8,7');
  assert('dataForPasteboardType 没有的类型：null', pb.dataForPasteboardType('com.example.none'), null);
  assert('setData 收的不是 Blob：TypeError', thrown(() => {
    // @ts-expect-error not a Blob
    pb.setData(Uint8Array.of(1), { forPasteboardType: 'com.example.bin' });
  }), 'TypeError');
  assert('setData 不给类型：TypeError', thrown(() => {
    // @ts-expect-error forPasteboardType is required
    pb.setData(new Blob(['x']));
  }), 'TypeError');
  pb.items = [{ 'com.example.bin': new Blob([Uint8Array.of(1)]) },
              { 'com.example.bin': new Blob([Uint8Array.of(2, 3)]) }];
  const dataList = pb.dataForPasteboardType('com.example.bin', { inItemSet: [0, 1] });
  assert('dataForPasteboardType 指定几条：Blob 的数组',
         Array.isArray(dataList) && dataList.every((b) => b instanceof Blob), true);
  assert('每个 Blob 的大小', dataList === null ? null : dataList.map((b) => b.size).join(), '1,2');
  const dataAll = pb.dataForPasteboardType('com.example.bin', { inItemSet: null });
  assert('inItemSet: null 是全部', dataAll === null ? null : dataAll.length, 2);

  // ---- Expiry ----
  pb.setItems([{ [TEXT]: 'short-lived' }], { expirationDate: new Date(Date.now() + 1000) });
  assert('设了过期时间：先还在', pb.string, 'short-lived');
  await sleep(2000);
  assert('过了过期时间：没了', pb.numberOfItems, 0);

  // ---- The change event ----
  /** @type {UIPasteboardChangeEvent[]} */
  const changes = [];
  const onChange = (/** @type {UIPasteboardChangeEvent} */ e) => { changes.push(e); };
  pb.addEventListener('change', onChange);
  pb.string = 'watched';
  await sleep(300);
  pb.removeEventListener('change', onChange);
  assert('自己写 App 的剪贴板也收到 change', changes.length > 0, true);
  if (changes.length > 0) {
    const e = changes[0];
    assert('change 是 UIPasteboardChangeEvent', e instanceof UIPasteboardChangeEvent, true);
    assert('typesAdded 是数组', Array.isArray(e.typesAdded), true);
    assert('typesRemoved 是数组', Array.isArray(e.typesRemoved), true);
    const added = changes.flatMap((c) => c.typesAdded);
    console.log('  ◦ change 来了 ' + changes.length + ' 次，typesAdded：' + JSON.stringify(added) +
                '，typesRemoved：' + JSON.stringify(changes.flatMap((c) => c.typesRemoved)));
    assert('typesAdded 里有纯文本', added.includes(TEXT), true);
  }
  const made = new UIPasteboardChangeEvent('change');
  assert('自己 new 的 change：typesAdded 默认空', JSON.stringify(made.typesAdded), '[]');
  const madeWith = new UIPasteboardChangeEvent('change', { typesAdded: ['a'], typesRemoved: ['b'] });
  assert('自己 new 的 change：带字段', madeWith.typesAdded.join() + '|' + madeWith.typesRemoved.join(),
         'a|b');

  // ---- Pattern detection ----
  // Pattern detection on iOS only accepts the general pasteboard; app-created pasteboards reject
  // with NSError ("The pasteboard name … is not valid.")
  pb.string = 'https://www.apple.com/';
  assert('自己的剪贴板调用 detectPatternsForPatterns 拒绝成 NSError',
         await rejected(pb.detectPatternsForPatterns(['probableWebURL'])), 'NSError');

  if (application.info.DTPlatformName === 'iphonesimulator') {
    general.string = 'https://www.apple.com/';
    const found = await general.detectPatternsForPatterns(['probableWebURL', 'number']);
    assert('detectPatternsForPatterns 给数组', Array.isArray(found), true);
    assert('网址：认出 probableWebURL', found.includes('probableWebURL'), true);
    assert('网址：不是 number', found.includes('number'), false);
    const webValue = await general.detectValuesForPatterns(['probableWebURL']);
    console.log('  ◦ probableWebURL 的值：' + JSON.stringify(webValue.probableWebURL));
    general.string = '42';
    const number = await general.detectValuesForPatterns(['number']);
    assert('detectValuesForPatterns：number 是数', number.number, 42);
    general.string = 'Visit https://example.com/x or mail someone@example.com, call +1 408 555 0100. ' +
                     'It costs $12.50.';
    const valuesFound = await general.detectValuesForPatterns(['link', 'emailAddress', 'phoneNumber',
                                                               'moneyAmount']);
    const link = valuesFound.link === undefined ? undefined : valuesFound.link[0];
    assert('link 是 DDMatchLink', link instanceof DDMatchLink, true);
    assert('DDMatchLink 是 DDMatch', link instanceof DDMatch, true);
    assert('DDMatchLink 的 URL', link === undefined ? null : link.URL, 'https://example.com/x');
    assert('DDMatch 的 matchedString', link === undefined ? null : link.matchedString,
           'https://example.com/x');
    const email = valuesFound.emailAddress === undefined ? undefined : valuesFound.emailAddress[0];
    assert('emailAddress 是 DDMatchEmailAddress', email instanceof DDMatchEmailAddress, true);
    assert('emailAddress 的地址', email === undefined ? null : email.emailAddress, 'someone@example.com');
    assert('emailAddress 的 label 是 null 或字符串',
           email === undefined ? null : email.label === null || typeof email.label === 'string', true);
    const phone = valuesFound.phoneNumber === undefined ? undefined : valuesFound.phoneNumber[0];
    assert('phoneNumber 是 DDMatchPhoneNumber', phone instanceof DDMatchPhoneNumber, true);
    console.log('  ◦ phoneNumber：' + (phone === undefined ? '没认出来' : phone.phoneNumber));
    const money = valuesFound.moneyAmount === undefined ? undefined : valuesFound.moneyAmount[0];
    assert('moneyAmount 是 DDMatchMoneyAmount', money instanceof DDMatchMoneyAmount, true);
    assert('moneyAmount 的数额', money === undefined ? null : money.amount, 12.5);
    assert('moneyAmount 的币种', money === undefined ? null : money.currency, 'USD');

    general.string = 'Meeting on July 4, 2027 at 3pm at 1 Infinite Loop, Cupertino, CA 95014. ' +
                     'Flight UA 123. Tracking 1Z999AA10123456784.';
    const more = await general.detectValuesForPatterns(['calendarEvent', 'postalAddress', 'flightNumber',
                                                        'shipmentTrackingNumber']);
    const event = more.calendarEvent === undefined ? undefined : more.calendarEvent[0];
    assert('calendarEvent 是 DDMatchCalendarEvent', event instanceof DDMatchCalendarEvent, true);
    assert('calendarEvent 的 startDate 是 Date',
           event === undefined ? null : event.startDate instanceof Date, true);
    assert('calendarEvent 的 isAllDay 是布尔', event === undefined ? null : typeof event.isAllDay, 'boolean');
    console.log('  ◦ calendarEvent：' + (event === undefined ? '没认出来'
      : JSON.stringify([event.startDate, event.startTimeZone, event.endDate, event.endTimeZone])));
    const address = more.postalAddress === undefined ? undefined : more.postalAddress[0];
    assert('postalAddress 是 DDMatchPostalAddress', address instanceof DDMatchPostalAddress, true);
    assert('postalAddress 的城市', address === undefined ? null : address.city, 'Cupertino');
    console.log('  ◦ postalAddress：' + (address === undefined ? '没认出来'
      : JSON.stringify([address.street, address.city, address.state, address.postalCode, address.country])));
    const flight = more.flightNumber === undefined ? undefined : more.flightNumber[0];
    console.log('  ◦ flightNumber：' + (flight === undefined ? '没认出来'
      : JSON.stringify([flight.airline, flight.flightNumber])));
    if (flight !== undefined) assert('flightNumber 是 DDMatchFlightNumber', flight instanceof DDMatchFlightNumber, true);
    const parcel = more.shipmentTrackingNumber === undefined ? undefined : more.shipmentTrackingNumber[0];
    console.log('  ◦ shipmentTrackingNumber：' + (parcel === undefined ? '没认出来'
      : JSON.stringify([parcel.carrier, parcel.trackingNumber])));
    if (parcel !== undefined) {
      assert('shipmentTrackingNumber 是 DDMatchShipmentTrackingNumber',
             parcel instanceof DDMatchShipmentTrackingNumber, true);
    }

    general.strings = ['12', 'https://www.apple.com/'];
    const perItem = await general.detectPatternsForPatterns(['number', 'probableWebURL'], { inItemSet: [0, 1] });
    assert('detectPatternsForPatterns 指定几条：每条一个数组',
           Array.isArray(perItem) && perItem.length === 2 && perItem.every(Array.isArray), true);
    assert('第一条是数', perItem[0].includes('number'), true);
    assert('第二条是网址', perItem[1].includes('probableWebURL'), true);
    const perItemValues = await general.detectValuesForPatterns(['number'], { inItemSet: null });
    assert('detectValuesForPatterns 指定全部：每条一个表', Array.isArray(perItemValues) && perItemValues.length, 2);
    assert('第一条的值', perItemValues[0].number, 12);
    const none = await general.detectPatternsForPatterns([]);
    assert('空的模式列表：空数组', JSON.stringify(none), '[]');
    general.string = null;
  } else {
    console.log('  ! 不在模拟器上，跳过 generalPasteboard 的识别读写断言（免得冲掉剪贴板）');
  }

  assert('模式名写错：TypeError', await rejectedOrThrown(() =>
    // @ts-expect-error not a pattern
    pb.detectPatternsForPatterns(['url'])), 'TypeError');
  assert('模式名写错：报错列出可选值', thrownOrRejectedMessage(() =>
    // @ts-expect-error not a pattern
    pb.detectValuesForPatterns(['url'])).includes('probableWebURL'), true);
  assert('模式不是数组：TypeError', await rejectedOrThrown(() =>
    // @ts-expect-error not an array
    pb.detectPatternsForPatterns('number')), 'TypeError');

  // ---- The DDMatch family ----
  for (const Cls of [DDMatch, DDMatchLink, DDMatchPhoneNumber, DDMatchEmailAddress,
                     DDMatchPostalAddress, DDMatchCalendarEvent, DDMatchShipmentTrackingNumber,
                     DDMatchFlightNumber, DDMatchMoneyAmount]) {
    assert(Cls.name + ' 不能 new', thrown(() => new (/** @type {any} */ (Cls))()), 'TypeError');
  }
  assert('DDMatchMoneyAmount 继承 DDMatch', DDMatchMoneyAmount.prototype instanceof DDMatch, true);
  assert('DDMatch 继承 NSObject', DDMatch.prototype instanceof NSObject, true);

  UIPasteboard.removePasteboardWithName(pb.name);
  assert('收尾：测试用的剪贴板删掉了', UIPasteboard.pasteboardWithName(pb.name), null);
}

/**
 * Name of the error, whether the call throws on the spot or returns a rejected Promise
 * @param {() => unknown} fn
 */
async function rejectedOrThrown(fn) {
  let p;
  try {
    p = fn();
  } catch (err) {
    return err instanceof Error ? err.name : String(err);
  }
  return rejected(p);
}

/**
 * The message of an error thrown on the spot. A returned Promise is quieted and gives ''
 * @param {() => unknown} fn
 */
function thrownOrRejectedMessage(fn) {
  try {
    const p = fn();
    if (p instanceof Promise) p.catch(() => {});
    return '';
  } catch (err) {
    return err instanceof Error ? err.message : String(err);
  }
}
