// Bitmap, second part: encoding to a file (compress), reading and writing pixels (getPixels,
// setPixels, setPixel, eraseColor), copying (copy) and creating a blank bitmap
// (Bitmap.createBitmap({ width, height, config })).
//
// - compress, getPixels and setPixels return a Promise: the work is done on a background thread.
//   Errors in the arguments reject the Promise as well.
// - Pixels are RGBA, one byte per channel, not premultiplied, sRGB, row by row (like the Web's
//   ImageData.data), whatever the bitmap's config.
// - compress encodes the pixels as they were at the call; setPixels copies the data at the call and
//   has changed the bitmap when its Promise resolves.
// - While compress / getPixels / setPixels is pending on a bitmap, its recycle() throws
//   InvalidStateError.
// - After setPixel, eraseColor and setPixels the views showing the bitmap redraw by themselves
//   (read on the screen through the test server's /pixel).
//
// The test images are in acceptance-android/assets/images/ (scripts/make-test-images.py):
//   halves.png  40 × 30, left half solid red, right half solid blue
//   alpha.png   20 × 10, all semi-transparent red (#ff000080)

import { TEST_SERVER_ORIGIN } from '../../../acceptance/src/test-server-config.js';

/** @param {number} ms */
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

/**
 * The screen pixel at (fx, fy), fractions of the screen's width and height: "r,g,b", or null if the
 * test server can't tell
 * @param {number} fx @param {number} fy
 */
async function pixel(fx, fy) {
  try {
    const res = await fetch(TEST_SERVER_ORIGIN + '/pixel?fx=' + fx + '&fy=' + fy);
    if (!res.ok) return null;
    const p = /** @type {{ r: number, g: number, b: number }} */ (await res.json());
    return [p.r, p.g, p.b].join(',');
  } catch {
    return null;
  }
}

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

/**
 * Why the Promise was rejected: "没拒" (not rejected) if it was fulfilled, the error's name if it was
 * rejected; "当场抛了" (threw on the spot) if no Promise was returned
 * @param {() => Promise<unknown>} fn
 */
async function rejected(fn) {
  let p;
  try {
    p = fn();
  } catch (err) {
    return '当场抛了 ' + (err instanceof Error ? err.name : typeof err);
  }
  try {
    await p;
    return '没拒';
  } catch (err) {
    return err instanceof Error ? err.name : typeof err;
  }
}

/**
 * One pixel of RGBA data, as "r,g,b,a"
 * @param {Uint8ClampedArray} data
 * @param {number} i the pixel's index
 */
const rgba = (data, i) => [data[i * 4], data[i * 4 + 1], data[i * 4 + 2], data[i * 4 + 3]].join(',');

/**
 * One pixel of RGBA data written like getPixel() writes a color
 * @param {Uint8ClampedArray} data
 * @param {number} i the pixel's index
 */
function colorAt(data, i) {
  /** @param {number} n */
  const hex = (n) => n.toString(16).padStart(2, '0');
  const a = data[i * 4 + 3];
  return '#' + hex(data[i * 4]) + hex(data[i * 4 + 1]) + hex(data[i * 4 + 2]) + (a === 255 ? '' : hex(a));
}

/**
 * @param {import("../main.js").StepContext} ctx
 */
export async function stepBitmapPixels(ctx) {
  const { assert } = ctx;
  console.log('--- 位图：编码、读写像素、复制、空白位图 ---');
  const PNG = 'images/halves.png';
  /** @type {any} */
  let bad;

  // ---- A blank bitmap ----
  const blank = Bitmap.createBitmap({ width: 4, height: 3 });
  assert('空白位图的宽是 4', blank.width, 4);
  assert('空白位图的高是 3', blank.height, 3);
  assert("空白位图默认是 'argb8888'", blank.config, 'argb8888');
  assert('空白位图可以改', blank.isMutable, true);
  assert('空白位图全透明', blank.getPixel(3, 2), '#00000000');
  assert('config 可以指定', Bitmap.createBitmap({ width: 1, height: 1, config: 'rgb565' }).config, 'rgb565');
  assert("空白位图不收 'hardware'，抛 TypeError",
         thrown(() => Bitmap.createBitmap({ width: 1, height: 1, config: 'hardware' })), 'TypeError');
  bad = 'argb';
  assert('config 写错抛 TypeError', thrown(() => Bitmap.createBitmap({ width: 1, height: 1, config: bad })), 'TypeError');
  bad = { width: 1 };
  assert('没给 height 抛 TypeError', thrown(() => Bitmap.createBitmap(bad)), 'TypeError');
  assert('宽是 0 抛 RangeError', thrown(() => Bitmap.createBitmap({ width: 0, height: 1 })), 'RangeError');
  bad = Bitmap;
  assert('什么都没给抛 TypeError', thrown(() => bad.createBitmap()), 'TypeError');
  bad = 5;
  assert('参数不是对象抛 TypeError', thrown(() => Bitmap.createBitmap(bad)), 'TypeError');
  const cropped = Bitmap.createBitmap(Bitmap.createBitmap({ width: 4, height: 4 }), { x: 1, y: 1, width: 2, height: 2 });
  assert('原来的裁剪写法照旧', cropped.width + '×' + cropped.height, '2×2');

  // ---- setPixel and eraseColor ----
  blank.eraseColor('#ff0000');
  assert('eraseColor 之后每个像素都是这个颜色', blank.getPixel(2, 1), '#ff0000');
  blank.setPixel(0, 0, '#00ff00');
  assert('setPixel 改了那一个', blank.getPixel(0, 0), '#00ff00');
  assert('setPixel 不碰旁边的', blank.getPixel(1, 0), '#ff0000');
  blank.setPixel(1, 0, '#0000ff80');
  assert('半透明的颜色原样读回', blank.getPixel(1, 0), '#0000ff80');
  assert('setPixel 出界抛 RangeError', thrown(() => blank.setPixel(4, 0, '#fff')), 'RangeError');
  assert('setPixel 坐标是负的抛 RangeError', thrown(() => blank.setPixel(0, -1, '#fff')), 'RangeError');
  assert('setPixel 颜色写错抛 TypeError', thrown(() => blank.setPixel(0, 0, 'reddish')), 'TypeError');
  assert('eraseColor 颜色写错抛 TypeError', thrown(() => blank.eraseColor('reddish')), 'TypeError');
  bad = blank;
  assert('setPixel 少一个参数抛 TypeError', thrown(() => bad.setPixel(0, 0)), 'TypeError');
  assert('eraseColor 没给参数抛 TypeError', thrown(() => bad.eraseColor()), 'TypeError');

  const frozen = await AImageDecoder.decodeBitmap(PNG, { allocator: 'software' });
  assert('解出来的位图默认不能改', frozen.isMutable, false);
  assert('往不能改的位图 setPixel 抛 NoModificationAllowedError',
         thrown(() => frozen.setPixel(0, 0, '#fff')), 'NoModificationAllowedError');
  assert('往不能改的位图 eraseColor 抛 NoModificationAllowedError',
         thrown(() => frozen.eraseColor('#fff')), 'NoModificationAllowedError');
  assert('不能改的位图没被改', frozen.getPixel(0, 0), '#ff0000');
  const hw = await AImageDecoder.decodeBitmap(PNG, { allocator: 'hardware' });
  assert("'hardware' 的位图 setPixel 抛 InvalidStateError", thrown(() => hw.setPixel(0, 0, '#fff')), 'InvalidStateError');
  assert("'hardware' 的位图 eraseColor 抛 InvalidStateError", thrown(() => hw.eraseColor('#fff')), 'InvalidStateError');
  const gone = Bitmap.createBitmap({ width: 1, height: 1 });
  gone.recycle();
  assert('回收了的 setPixel 抛 InvalidStateError', thrown(() => gone.setPixel(0, 0, '#fff')), 'InvalidStateError');
  assert('回收了的 eraseColor 抛 InvalidStateError', thrown(() => gone.eraseColor('#fff')), 'InvalidStateError');

  // ---- getPixels ----
  const all = await frozen.getPixels();
  assert('getPixels 给的是 Uint8ClampedArray', all instanceof Uint8ClampedArray, true);
  assert('整张图是 40 × 30 × 4 个字节', all.length, 4800);
  assert('左上角是红的', rgba(all, 0), '255,0,0,255');
  assert('第一行最右边是蓝的', rgba(all, 39), '0,0,255,255');
  assert('逐行排：最后一行第一个是红的', rgba(all, 29 * 40), '255,0,0,255');
  const part = await frozen.getPixels({ x: 19, y: 2, width: 2, height: 1 });
  assert('给了区域只读那一块', part.length, 8);
  assert('区域里第一个是红的', rgba(part, 0), '255,0,0,255');
  assert('区域里第二个是蓝的', rgba(part, 1), '0,0,255,255');
  all[0] = 0;
  assert('改读出来的数组不影响位图', frozen.getPixel(0, 0), '#ff0000');
  const again = await frozen.getPixels();
  assert('每次给一个新的数组', again !== all && again[0] === 255, true);
  const alpha = await AImageDecoder.decodeBitmap('images/alpha.png', { allocator: 'software' });
  const alphaPixel = await alpha.getPixels({ x: 0, y: 0, width: 1, height: 1 });
  assert('不预乘：半透明的红，红色通道还是 255', rgba(alphaPixel, 0), '255,0,0,128');
  assert('和 getPixel 读到的是同一个颜色', colorAt(alphaPixel, 0), alpha.getPixel(0, 0));
  const rgb565 = frozen.copy({ config: 'rgb565' });
  assert("'rgb565' 的位图也给 RGBA", rgba(await rgb565.getPixels({ x: 39, y: 0, width: 1, height: 1 }), 0), '0,0,255,255');
  assert('区域出界以 RangeError 被拒',
         await rejected(() => frozen.getPixels({ x: 39, y: 0, width: 2, height: 1 })), 'RangeError');
  assert('区域的宽是 0 以 RangeError 被拒',
         await rejected(() => frozen.getPixels({ x: 0, y: 0, width: 0, height: 1 })), 'RangeError');
  bad = 'all';
  assert('区域不是对象以 TypeError 被拒', await rejected(() => frozen.getPixels(bad)), 'TypeError');
  bad = { x: 0, y: 0, width: 1 };
  assert('区域少了 height 以 TypeError 被拒', await rejected(() => frozen.getPixels(bad)), 'TypeError');
  assert('区域给 null 当成整张图', (await frozen.getPixels(null)).length, 4800);
  assert("'hardware' 的位图以 InvalidStateError 被拒", await rejected(() => hw.getPixels()), 'InvalidStateError');
  assert('回收了的以 InvalidStateError 被拒', await rejected(() => gone.getPixels()), 'InvalidStateError');

  // ---- setPixels ----
  const canvas = Bitmap.createBitmap({ width: 2, height: 2 });
  const four = new Uint8ClampedArray([255, 0, 0, 255, 0, 255, 0, 255, 0, 0, 255, 255, 0, 0, 0, 0]);
  assert('setPixels 兑现成 undefined', await canvas.setPixels(four), undefined);
  assert('setPixels 之后左上是红的', canvas.getPixel(0, 0), '#ff0000');
  assert('右上是绿的', canvas.getPixel(1, 0), '#00ff00');
  assert('左下是蓝的', canvas.getPixel(0, 1), '#0000ff');
  assert('右下是透明的', canvas.getPixel(1, 1), '#00000000');
  await canvas.setPixels(new Uint8Array([255, 255, 255, 255]), { x: 1, y: 1, width: 1, height: 1 });
  assert('收 Uint8Array，只改给的区域', canvas.getPixel(1, 1) + ' ' + canvas.getPixel(0, 0), '#ffffff #ff0000');
  await canvas.setPixels(new Uint8ClampedArray([0, 0, 255, 128]), { x: 0, y: 0, width: 1, height: 1 });
  assert('半透明按不预乘写进去，读回一样', canvas.getPixel(0, 0), '#0000ff80');
  const data = new Uint8ClampedArray(4).fill(255);
  const pending = canvas.setPixels(data, { x: 1, y: 0, width: 1, height: 1 });
  data.fill(0);
  await pending;
  assert('调用之后改 data 不影响结果', canvas.getPixel(1, 0), '#ffffff');
  assert('长度不对以 RangeError 被拒', await rejected(() => canvas.setPixels(new Uint8ClampedArray(3))), 'RangeError');
  bad = [0, 0, 0, 0];
  assert('普通数组以 TypeError 被拒', await rejected(() => canvas.setPixels(bad)), 'TypeError');
  bad = new Float32Array(16);
  assert('Float32Array 以 TypeError 被拒', await rejected(() => canvas.setPixels(bad)), 'TypeError');
  bad = canvas;
  assert('没给 data 以 TypeError 被拒', await rejected(() => bad.setPixels()), 'TypeError');
  assert('区域出界以 RangeError 被拒',
         await rejected(() => canvas.setPixels(new Uint8ClampedArray(8), { x: 1, y: 0, width: 2, height: 1 })), 'RangeError');
  assert('不能改的位图以 NoModificationAllowedError 被拒',
         await rejected(() => frozen.setPixels(new Uint8ClampedArray(4800))), 'NoModificationAllowedError');
  assert("'hardware' 的位图以 InvalidStateError 被拒",
         await rejected(() => hw.setPixels(new Uint8ClampedArray(4800))), 'InvalidStateError');
  assert('回收了的以 InvalidStateError 被拒',
         await rejected(() => gone.setPixels(new Uint8ClampedArray(4))), 'InvalidStateError');
  const target = Bitmap.createBitmap({ width: 40, height: 30 });
  await target.setPixels(await frozen.getPixels());
  assert('getPixels 读出来的交给 setPixels，像素一样',
         target.getPixel(0, 29) + ' ' + target.getPixel(39, 29), '#ff0000 #0000ff');

  // ---- copy ----
  const c1 = frozen.copy();
  assert('copy 给一个新的位图', c1 !== frozen && c1 instanceof Bitmap, true);
  assert('copy 默认是同一个 config', c1.config, frozen.config);
  assert('copy 默认不能改', c1.isMutable, false);
  assert('copy 像素一样', c1.getPixel(39, 0), '#0000ff');
  const c2 = frozen.copy({ isMutable: true });
  assert('isMutable: true 复制出可以改的', c2.isMutable, true);
  c2.eraseColor('#00ff00');
  assert('改复制出来的不影响原来的', frozen.getPixel(0, 0), '#ff0000');
  assert('copy 可以换 config', rgb565.config, 'rgb565');
  const fromHw = hw.copy({ config: 'argb8888' });
  assert("'hardware' 的复制成 'argb8888' 就能读像素", fromHw.getPixel(0, 0), '#ff0000');
  assert("copy 成 'hardware'", frozen.copy({ config: 'hardware' }).config, 'hardware');
  assert("copy 成 'hardware' 又要可改抛 TypeError",
         thrown(() => frozen.copy({ config: 'hardware', isMutable: true })), 'TypeError');
  bad = { config: 'x' };
  assert('copy 的 config 写错抛 TypeError', thrown(() => frozen.copy(bad)), 'TypeError');
  bad = 5;
  assert('copy 的参数不是对象抛 TypeError', thrown(() => frozen.copy(bad)), 'TypeError');
  assert('copy 的参数给 null 当成空的', frozen.copy(null).isMutable, false);
  assert('回收了的 copy 抛 InvalidStateError', thrown(() => gone.copy()), 'InvalidStateError');

  // ---- compress ----
  const png = await frozen.compress({ format: 'png' });
  assert('compress 给的是 Blob', png instanceof Blob, true);
  assert("'png' 的 type 是 image/png", png.type, 'image/png');
  const back = await AImageDecoder.decodeBitmap(png, { allocator: 'software' });
  assert('png 解回来尺寸一样', back.width + '×' + back.height, '40×30');
  assert('png 无损：像素一样', back.getPixel(0, 0) + ' ' + back.getPixel(39, 0), '#ff0000 #0000ff');
  const jpeg = await frozen.compress({ format: 'jpeg', quality: 90 });
  assert("'jpeg' 的 type 是 image/jpeg", jpeg.type, 'image/jpeg');
  assert('jpeg 解得出来', (await AImageDecoder.decodeHeader(jpeg)).mimeType, 'image/jpeg');
  const webp = await frozen.compress({ format: 'webpLossy', quality: 80 });
  assert("'webpLossy' 的 type 是 image/webp", webp.type, 'image/webp');
  assert('有损 webp 解得出来', (await AImageDecoder.decodeHeader(webp)).mimeType, 'image/webp');
  const lossless = await frozen.compress({ format: 'webpLossless' });
  assert("'webpLossless' 的 type 是 image/webp", lossless.type, 'image/webp');
  const losslessBack = await AImageDecoder.decodeBitmap(lossless, { allocator: 'software' });
  assert('无损 webp：像素一样', losslessBack.getPixel(0, 0) + ' ' + losslessBack.getPixel(39, 0), '#ff0000 #0000ff');

  // Quality: 0–100 integer (decimal truncated toward zero, defaults to 92)
  const noisy = Bitmap.createBitmap({ width: 64, height: 64 });
  const noise = new Uint8ClampedArray(64 * 64 * 4);
  crypto.getRandomValues(noise);
  for (let i = 3; i < noise.length; i += 4) noise[i] = 255;
  await noisy.setPixels(noise);
  const low = await noisy.compress({ format: 'jpeg', quality: 10 });
  const high = await noisy.compress({ format: 'jpeg', quality: 100 });
  assert('quality 低的文件小', low.size < high.size, true);
  const byDefault = await noisy.compress({ format: 'jpeg' });
  const at92 = await noisy.compress({ format: 'jpeg', quality: 92 });
  assert('不给 quality 就是 92', byDefault.size, at92.size);
  const at92Decimal = await noisy.compress({ format: 'jpeg', quality: 92.8 });
  assert('quality 小数只取整数部分（92.8 → 92）', at92Decimal.size, at92.size);
  const pngLow = await noisy.compress({ format: 'png', quality: 10 });
  const pngPlain = await noisy.compress({ format: 'png' });
  assert('无损的格式不管 quality', pngLow.size, pngPlain.size);

  // The pixels at the call are encoded
  const live = Bitmap.createBitmap({ width: 4, height: 4 });
  live.eraseColor('#ff0000');
  const encoding = live.compress({ format: 'png' });
  live.eraseColor('#00ff00');
  const snapshot = await AImageDecoder.decodeBitmap(await encoding, { allocator: 'software' });
  assert('编码的是调用那一刻的像素', snapshot.getPixel(0, 0), '#ff0000');

  const fromHardware = await AImageDecoder.decodeBitmap(await hw.compress({ format: 'png' }), { allocator: 'software' });
  assert("'hardware' 的位图也能编码", fromHardware.getPixel(39, 0), '#0000ff');

  bad = frozen;
  assert('没给 options 以 TypeError 被拒', await rejected(() => bad.compress()), 'TypeError');
  assert('没给 format 以 TypeError 被拒', await rejected(() => bad.compress({})), 'TypeError');
  assert("format 写成 'gif' 以 TypeError 被拒", await rejected(() => bad.compress({ format: 'gif' })), 'TypeError');
  assert('quality 是 101 以 RangeError 被拒',
         await rejected(() => frozen.compress({ format: 'jpeg', quality: 101 })), 'RangeError');
  assert('quality 是 -1 以 RangeError 被拒',
         await rejected(() => frozen.compress({ format: 'jpeg', quality: -1 })), 'RangeError');
  bad = 'abc';
  assert("quality 是 'abc' 以 TypeError 被拒",
         await rejected(() => frozen.compress({ format: 'jpeg', quality: bad })), 'TypeError');
  assert('回收了的以 InvalidStateError 被拒', await rejected(() => gone.compress({ format: 'png' })), 'InvalidStateError');

  // ---- recycle() while something is pending ----
  for (const [what, start] of /** @type {[string, (b: Bitmap) => Promise<unknown>][]} */ ([
    ['getPixels', (b) => b.getPixels()],
    ['setPixels', (b) => b.setPixels(new Uint8ClampedArray(64 * 64 * 4))],
    ['compress', (b) => b.compress({ format: 'png' })],
  ])) {
    const busy = Bitmap.createBitmap({ width: 64, height: 64 });
    const working = start(busy);
    assert(what + ' 没完时 recycle 抛 InvalidStateError', thrown(() => busy.recycle()), 'InvalidStateError');
    await working;
    busy.recycle();
    assert(what + ' 完了之后 recycle 可以', busy.isRecycled, true);
  }

  // ---- Writing to a bitmap that is displayed ----
  // The views showing it redraw by themselves after the pixels change: read on the screen through
  // the test server's /pixel (one screenshot per read). One 4 × 4 image, stretched over both halves
  // of the screen: the top half is an ImageView's image, the bottom half a view's background, held
  // inside a RippleDrawable. Cell (0, 0) of each half is its top-left sixteenth
  const activity = ctx.activity;
  if (activity !== undefined) {
    const shown = Bitmap.createBitmap({ width: 4, height: 4 });
    shown.eraseColor('#ff0000');
    const half = { width: /** @type {const} */ ('matchParent'), height: 0, weight: 1 };
    const image = new ImageView();
    image.scaleType = 'fitXY';
    const imageDrawable = new BitmapDrawable(shown);
    imageDrawable.isFilterBitmap = false;
    image.drawable = imageDrawable;
    image.layout = half;
    const backed = new View();
    const inner = new BitmapDrawable(shown);
    inner.isFilterBitmap = false;
    const ripple = new RippleDrawable('#00000000');
    ripple.content = inner;
    backed.background = ripple;
    backed.layout = half;
    const box = new LinearLayout();
    box.orientation = 'vertical';
    box.addView(image);
    box.addView(backed);
    const before = activity.contentView;
    activity.contentView = box;
    await sleep(600);
    assert('显示着的图：一开始 ImageView 那半是红的', await pixel(0.5, 0.3), '255,0,0');
    assert('显示着的图：一开始背景那半是红的', await pixel(0.5, 0.8), '255,0,0');

    shown.eraseColor('#0000ff');
    assert('显示着的图 eraseColor 之后读回新颜色', shown.getPixel(3, 3), '#0000ff');
    await sleep(600);
    assert('eraseColor 之后 ImageView 跟着变蓝', await pixel(0.5, 0.3), '0,0,255');
    assert('eraseColor 之后背景（套在 RippleDrawable 里）跟着变蓝', await pixel(0.5, 0.8), '0,0,255');

    shown.setPixel(0, 0, '#00ff00');
    assert('显示着的图 setPixel 之后读回新颜色', shown.getPixel(0, 0), '#00ff00');
    await sleep(600);
    assert('setPixel 之后 ImageView 左上角跟着变绿', await pixel(0.12, 0.06), '0,255,0');
    assert('setPixel 之后背景左上角跟着变绿', await pixel(0.12, 0.56), '0,255,0');

    const yellow = new Uint8ClampedArray(4 * 4 * 4);
    for (let i = 0; i < 4 * 4; i++) yellow.set([255, 255, 0, 255], i * 4);
    await shown.setPixels(yellow);
    assert('显示着的图 setPixels 兑现之后读回新像素', shown.getPixel(2, 2), '#ffff00');
    await sleep(600);
    assert('setPixels 之后 ImageView 跟着变黄', await pixel(0.5, 0.3), '255,255,0');
    assert('setPixels 之后背景跟着变黄', await pixel(0.5, 0.8), '255,255,0');
    activity.contentView = before;
  }
}
