import { iosMajor, isSimulator } from '../support.js';

// Recognizing barcodes in an image: BarcodeDetector (core, following the Web's Shape Detection
// API).
//
// Assets are in acceptance/assets/:
//   qr-one.png  400×400 pixels, one QR code with the content https://example.com/a. The code
//               (with its white margin) is drawn at (120, 20), 216 pixels square. It sits
//               toward the top so the top and bottom margins differ, which makes a flipped
//               coordinate origin (Vision's origin is bottom-left) obvious at a glance
//   qr-two.png  640×400 pixels, two QR codes side by side: https://example.com/b on the left,
//               https://example.com/c on the right
//   dot.png     a single dot, no code
//
// The expected boxes were measured on a Mac with the same framework (Vision): the code's box in
// qr-one is around (128, 28, 200, 200) pixels. The assertions below allow a 10-pixel margin instead
// of matching to the pixel

const FORMATS = ['aztec', 'code_128', 'code_39', 'code_93', 'codabar', 'data_matrix',
                 'ean_13', 'ean_8', 'itf', 'pdf417', 'qr_code', 'upc_a', 'upc_e'];

/** @param {() => unknown} fn */
function thrown(fn) {
  try {
    fn();
    return '没抛';
  } catch (err) {
    return err instanceof Error ? err.name : String(err);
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
 * @param {number} value
 * @param {number} expected
 * @param {number} slack
 */
const near = (value, expected, slack) => Math.abs(value - expected) <= slack;

/**
 * A code's box and all four corners are inside the image
 * @param {DetectedBarcode} code
 * @param {number} width
 * @param {number} height
 */
function insideImage(code, width, height) {
  const box = code.boundingBox;
  const boxInside = box.x >= 0 && box.y >= 0 && box.width > 0 && box.height > 0 &&
                    box.x + box.width <= width && box.y + box.height <= height;
  const cornersInside = code.cornerPoints.every((p) => p.x >= 0 && p.x <= width &&
                                                       p.y >= 0 && p.y <= height);
  return boxInside && cornersInside;
}

/** @param {import("../main.js").StepContext} ctx */
export async function stepBarcodeDetector(ctx) {
  const { assert } = ctx;
  console.log('--- BarcodeDetector ---');
  if (typeof BarcodeDetector !== 'function') {
    assert('BarcodeDetector：全局上有这个类', typeof BarcodeDetector, 'function');
    return;
  }

  // ---- Class ----
  assert('BarcodeDetector：不继承任何类',
         Object.getPrototypeOf(BarcodeDetector.prototype), Object.prototype);
  class Sub extends BarcodeDetector {}
  assert('BarcodeDetector：能继承', new Sub() instanceof BarcodeDetector, true);

  // ---- getSupportedFormats ----
  const supportedPromise = BarcodeDetector.getSupportedFormats();
  assert('getSupportedFormats：返回 Promise', supportedPromise instanceof Promise, true);
  const supported = await supportedPromise;
  console.log('  · 实测：这台设备认得 ' + supported.join(', '));
  assert('getSupportedFormats：兑现成数组', Array.isArray(supported), true);
  assert('getSupportedFormats：认得 qr_code', supported.includes('qr_code'), true);
  assert('getSupportedFormats：名字都是 Web 的那 13 个之一',
         supported.every((f) => FORMATS.includes(f)), true);
  assert('getSupportedFormats：没有重复', new Set(supported).size, supported.length);

  // ---- Construction ----
  assert('构造：不带参数', thrown(() => new BarcodeDetector()), '没抛');
  assert('构造：空的 options', thrown(() => new BarcodeDetector({})), '没抛');
  assert('构造：options 是 null', thrown(() => new BarcodeDetector(null)), '没抛');
  assert('构造：formats 是 undefined 视为没带',
         thrown(() => new BarcodeDetector({ formats: undefined })), '没抛');
  assert('构造：formats 写 qr_code', thrown(() => new BarcodeDetector({ formats: ['qr_code'] })), '没抛');
  assert('构造：13 个名字全写上', thrown(() => new BarcodeDetector({
    formats: /** @type {BarcodeFormat[]} */ (FORMATS) })), '没抛');
  // @ts-expect-error deliberately invalid format name
  assert('构造：不认识的格式名抛 TypeError', thrown(() => new BarcodeDetector({ formats: ['qr'] })), 'TypeError');
  // @ts-expect-error the Web's unknown cannot be used to construct
  assert('构造：unknown 抛 TypeError', thrown(() => new BarcodeDetector({ formats: ['unknown'] })), 'TypeError');
  assert('构造：formats 是空数组抛 TypeError', thrown(() => new BarcodeDetector({ formats: [] })), 'TypeError');
  // @ts-expect-error formats must be an array
  assert('构造：formats 是字符串抛 TypeError', thrown(() => new BarcodeDetector({ formats: 'qr_code' })), 'TypeError');

  // ---- Assets ----
  const one = UIImage.imageNamed('JS/assets/qr-one');
  const two = UIImage.imageNamed('JS/assets/qr-two');
  const dot = UIImage.imageNamed('JS/assets/dot');
  if (one === null || two === null || dot === null) {
    assert('素材：qr-one、qr-two、dot 三张图都在', false, true);
    return;
  }
  assert('素材：qr-one 是 400×400', one.size.width + '×' + one.size.height + ' @' + one.scale, '400×400 @1');

  const detector = new BarcodeDetector();

  // ---- One code ----
  const pending = detector.detect(one);
  assert('detect：返回 Promise', pending instanceof Promise, true);
  /** @type {DetectedBarcode[]} */
  let found;
  try {
    found = await pending;
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    if (isSimulator() && iosMajor() < 26 && message.includes('inference context')) {
      console.log('  ! iOS 26 以下模拟器不支持 Vision 推理上下文（' + message + '），条码识别未验证');
      return;
    }
    throw err;
  }
  assert('detect：一个码的图认出一个', found.length, 1);
  const code = found[0];
  if (code !== undefined) {
    console.log('  · 实测：框 ' + JSON.stringify(code.boundingBox) + '，角 ' +
                JSON.stringify(code.cornerPoints));
    assert('detect：rawValue 是码里的内容', code.rawValue, 'https://example.com/a');
    assert('detect：format 是 qr_code', code.format, 'qr_code');
    assert('detect：框和四个角都在图片里面', insideImage(code, 400, 400), true);
    const box = code.boundingBox;
    assert('detect：框的位置是像素、原点在左上（约 128, 28）',
           near(box.x, 128, 10) && near(box.y, 28, 10), true);
    assert('detect：框的大小是像素（约 200×200）',
           near(box.width, 200, 10) && near(box.height, 200, 10), true);
    assert('detect：四个角', code.cornerPoints.length, 4);
    const [tl, tr, br, bl] = code.cornerPoints;
    assert('detect：角按左上、右上、右下、左下排',
           tl !== undefined && tr !== undefined && br !== undefined && bl !== undefined &&
           near(tl.x, 128, 10) && near(tl.y, 28, 10) && near(tr.x, 328, 10) && near(tr.y, 28, 10) &&
           near(br.x, 328, 10) && near(br.y, 228, 10) && near(bl.x, 128, 10) && near(bl.y, 228, 10),
           true);
  }

  // ---- Two codes ----
  const both = await detector.detect(two);
  assert('detect：两个码的图认出两个', both.length, 2);
  const sorted = both.slice().sort((a, b) => a.boundingBox.x - b.boundingBox.x);
  assert('detect：左边那个是 b、右边那个是 c', sorted.map((c) => c.rawValue).join(' '),
         'https://example.com/b https://example.com/c');
  assert('detect：两个码都在图片里面', both.every((c) => insideImage(c, 640, 400)), true);

  // ---- Blob ----
  const fs = application.fileSystem;
  const bytes = await fs.readBytes(fs.assets + '/qr-one.png');
  const fromBlob = await detector.detect(new Blob([bytes], { type: 'image/png' }));
  assert('detect：Blob 里的图片字节也认得', fromBlob.map((c) => c.rawValue).join(' '),
         'https://example.com/a');
  const sameBox = fromBlob[0] !== undefined && code !== undefined &&
                  near(fromBlob[0].boundingBox.x, code.boundingBox.x, 1) &&
                  near(fromBlob[0].boundingBox.y, code.boundingBox.y, 1);
  assert('detect：Blob 和 UIImage 给的框一样', sameBox, true);

  // ---- No code, and looking only for certain formats ----
  assert('detect：没有码兑现空数组', (await detector.detect(dot)).length, 0);
  const onlyEan = new BarcodeDetector({ formats: ['ean_13'] });
  assert('detect：只找 ean_13 时二维码不算', (await onlyEan.detect(one)).length, 0);
  const onlyQr = new BarcodeDetector({ formats: ['qr_code'] });
  assert('detect：只找 qr_code 时认得出', (await onlyQr.detect(two)).length, 2);

  // ---- Recognizing several images at once ----
  const all = await Promise.all([detector.detect(one), detector.detect(two), detector.detect(one)]);
  assert('detect：同时识别三张', all.map((r) => r.length).join(','), '1,2,1');

  // ---- Rejections ----
  // @ts-expect-error deliberately wrong argument
  assert('detect：数以 TypeError 拒绝', await rejected(detector.detect(123)), 'TypeError');
  // @ts-expect-error deliberately wrong argument
  assert('detect：null 以 TypeError 拒绝', await rejected(detector.detect(null)), 'TypeError');
  // @ts-expect-error deliberately wrong argument
  assert('detect：不是图片的原生对象以 TypeError 拒绝', await rejected(detector.detect(new UIView())),
         'TypeError');
  assert('detect：Blob 里不是图片，以 TypeError 拒绝',
         await rejected(detector.detect(new Blob(['not an image']))), 'TypeError');
}
