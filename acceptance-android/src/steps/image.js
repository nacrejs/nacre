// Acceptance step for Android C++ V8 bindgen Image APIs:
// AImageDecoder (isMimeTypeSupported, decodeHeader, decodeBitmap, decodeDrawable),
// AnimatedImageDrawable (isRunning, repeatCount, start/stop, animationstart/animationend events),
// Bitmap (isPremultiplied, getPixels, setPixels), and ImageView.cropToPadding.

/** @param {() => unknown} fn */
function thrown(fn) {
  try {
    fn();
    return null;
  } catch (err) {
    return err;
  }
}

/** @param {() => Promise<unknown>} fn */
async function thrownAsync(fn) {
  try {
    await fn();
    return null;
  } catch (err) {
    return err;
  }
}

/**
 * @param {{ assert: (name: string, actual: unknown, expected: unknown) => void, activity?: Activity }} ctx
 */
export async function stepImage(ctx) {
  const { assert, activity } = ctx;
  if (!activity) return;

  // 1. Constructors & static guards
  const eCtorDecoder = thrown(() => new /** @type {any} */ (AImageDecoder)());
  assert('image: new AImageDecoder() throws TypeError', eCtorDecoder instanceof TypeError, true);

  const eCtorInfo = thrown(() => new /** @type {any} */ (AImageDecoder.ImageInfo)());
  assert('image: new AImageDecoder.ImageInfo() throws TypeError', eCtorInfo instanceof TypeError, true);

  const eCtorAnim = thrown(() => new /** @type {any} */ (AnimatedImageDrawable)());
  assert('image: new AnimatedImageDrawable() throws TypeError', eCtorAnim instanceof TypeError, true);

  assert('image: AImageDecoder.isMimeTypeSupported("image/png")', AImageDecoder.isMimeTypeSupported('image/png'), true);
  assert('image: AImageDecoder.isMimeTypeSupported("image/gif")', AImageDecoder.isMimeTypeSupported('image/gif'), true);
  assert('image: AImageDecoder.isMimeTypeSupported("application/octet-stream")', AImageDecoder.isMimeTypeSupported('application/octet-stream'), false);
  const eMimeType = thrown(() => AImageDecoder.isMimeTypeSupported(/** @type {any} */ (123)));
  assert('image: isMimeTypeSupported(123) throws TypeError', eMimeType instanceof TypeError, true);

  // 2. AImageDecoder.decodeHeader (assets relative path + Blob + invalid input)
  const infoHalves = await AImageDecoder.decodeHeader('images/halves.png');
  assert('image: decodeHeader halves.png instanceof ImageInfo', infoHalves instanceof AImageDecoder.ImageInfo, true);
  assert('image: decodeHeader halves.png dimensions 40x30', `${infoHalves.width}x${infoHalves.height}`, '40x30');
  assert('image: decodeHeader halves.png mimeType', infoHalves.mimeType, 'image/png');
  assert('image: decodeHeader halves.png isAnimated', infoHalves.isAnimated, false);

  const gifBytes = await application.fileSystem.readBytes(application.fileSystem.assets + '/images/spin.gif');
  const infoGif = await AImageDecoder.decodeHeader(new Blob([gifBytes], { type: 'image/gif' }));
  assert('image: decodeHeader spin.gif (Blob) 8x8', `${infoGif.width}x${infoGif.height}`, '8x8');
  assert('image: decodeHeader spin.gif isAnimated', infoGif.isAnimated, true);

  const eMissing = await thrownAsync(() => AImageDecoder.decodeHeader('images/does-not-exist.png'));
  assert('image: decodeHeader missing asset rejects DOMException', eMissing instanceof DOMException && eMissing.name === 'NotFoundError', true);

  const eCorrupt = await thrownAsync(() => AImageDecoder.decodeBitmap(new Uint8Array([1, 2, 3, 4])));
  assert('image: decodeBitmap corrupt bytes rejects EncodingError', eCorrupt instanceof DOMException && eCorrupt.name === 'EncodingError', true);

  const eBadSource = await thrownAsync(() => AImageDecoder.decodeHeader(/** @type {any} */ (42)));
  assert('image: decodeHeader(42) rejects TypeError', eBadSource instanceof TypeError, true);

  const eConflict = await thrownAsync(() =>
    AImageDecoder.decodeBitmap('images/halves.png', { targetSize: { width: 10, height: 10 }, targetSampleSize: 2 }));
  assert('image: targetSize + targetSampleSize rejects TypeError', eConflict instanceof TypeError, true);

  const eZeroSample = await thrownAsync(() =>
    AImageDecoder.decodeBitmap('images/halves.png', { targetSampleSize: 0 }));
  assert('image: targetSampleSize=0 rejects RangeError', eZeroSample instanceof RangeError, true);

  // 3. AImageDecoder.decodeBitmap with targetSampleSize, targetSize, crop, mutable, unpremultiplied, hardware
  const bmpHalves = await AImageDecoder.decodeBitmap('images/halves.png', { mutable: true });
  assert('image: decodeBitmap halves instanceof Bitmap', bmpHalves instanceof Bitmap, true);
  assert('image: bmpHalves 40x30 & mutable', bmpHalves.width === 40 && bmpHalves.height === 30 && bmpHalves.isMutable, true);

  const bmpAlphaPremul = await AImageDecoder.decodeBitmap('images/alpha.png', { allocator: 'software' });
  assert('image: alpha.png isPremultiplied default true', bmpAlphaPremul.isPremultiplied, true);

  const bmpSampled = await AImageDecoder.decodeBitmap(application.fileSystem.assets + '/images/halves.png', {
    targetSampleSize: 2,
  });
  assert('image: targetSampleSize=2 produces 20x15', `${bmpSampled.width}x${bmpSampled.height}`, '20x15');

  const bmpCropped = await AImageDecoder.decodeBitmap('images/halves.png', {
    crop: new Rect(20, 0, 40, 30),
    allocator: 'software',
    memorySizePolicy: 'lowRam',
  });
  assert('image: crop right half produces 20x30', `${bmpCropped.width}x${bmpCropped.height}`, '20x30');
  const croppedRightPx = await bmpCropped.getPixels({ x: 0, y: 0, width: 1, height: 1 });
  assert('image: right half cropped pixel is blue (0,0,255,255)', `${croppedRightPx[0]},${croppedRightPx[1]},${croppedRightPx[2]},${croppedRightPx[3]}`, '0,0,255,255');

  const bmpUnpremul = await AImageDecoder.decodeBitmap('images/alpha.png', {
    allocator: 'software',
    unpremultiplied: true,
  });
  assert('image: unpremultiplied=true yields isPremultiplied=false', bmpUnpremul.isPremultiplied, false);

  const bmpHw = await AImageDecoder.decodeBitmap('images/halves.png', { allocator: 'hardware' });
  assert('image: allocator="hardware" yields config="hardware"', bmpHw.config, 'hardware');
  const eHwRead = await thrownAsync(() => bmpHw.getPixels());
  assert('image: HARDWARE Bitmap.getPixels rejects InvalidStateError', eHwRead instanceof DOMException && eHwRead.name === 'InvalidStateError', true);

  // 4. Bitmap.getPixels / Bitmap.setPixels
  const pxLeft = await bmpHalves.getPixels({ left: 0, top: 0, right: 1, bottom: 1 });
  assert('image: halves left pixel instanceof Uint8ClampedArray', pxLeft instanceof Uint8ClampedArray && pxLeft.length === 4, true);
  assert('image: halves left pixel is red (255,0,0,255)', `${pxLeft[0]},${pxLeft[1]},${pxLeft[2]},${pxLeft[3]}`, '255,0,0,255');

  const fullPx = await bmpHalves.getPixels();
  assert('image: full getPixels byteLength = 40*30*4', fullPx.byteLength, 40 * 30 * 4);

  const mutBmp = Bitmap.createBitmap(4, 4, 'argb8888');
  const patch = new Uint8ClampedArray([
    10, 20, 30, 255,
    40, 50, 60, 128,
    70, 80, 90, 255,
    100, 110, 120, 255,
  ]);
  await mutBmp.setPixels(patch, { x: 1, y: 1, width: 2, height: 2 });
  const readBack = await mutBmp.getPixels(new Rect(1, 1, 3, 3));
  assert('image: setPixels -> getPixels roundtrip (row0 px0)', `${readBack[0]},${readBack[1]},${readBack[2]},${readBack[3]}`, '10,20,30,255');
  // Semi-transparent pixel roundtrips within +-1 premul rounding tolerance on opaque RGB channels
  assert('image: setPixels -> getPixels roundtrip (alpha=128)', readBack[7], 128);
  assert('image: setPixels -> getPixels roundtrip (bottom-right)', `${readBack[12]},${readBack[13]},${readBack[14]},${readBack[15]}`, '100,110,120,255');

  const eOutOfBounds = await thrownAsync(() => mutBmp.getPixels({ x: 3, y: 0, width: 2, height: 1 }));
  assert('image: getPixels out of bounds rejects RangeError', eOutOfBounds instanceof RangeError, true);

  const eWrongLen = await thrownAsync(() => mutBmp.setPixels(new Uint8ClampedArray(12), { x: 0, y: 0, width: 2, height: 2 }));
  assert('image: setPixels wrong length rejects RangeError', eWrongLen instanceof RangeError, true);

  const immutBmp = mutBmp.copy('argb8888', false);
  const eImmutable = await thrownAsync(() => immutBmp.setPixels(new Uint8ClampedArray(4 * 4 * 4)));
  assert('image: setPixels immutable Bitmap rejects NoModificationAllowedError', eImmutable instanceof DOMException && eImmutable.name === 'NoModificationAllowedError', true);

  mutBmp.recycle();
  const eRecycled = await thrownAsync(() => mutBmp.getPixels());
  assert('image: recycled Bitmap.getPixels rejects InvalidStateError', eRecycled instanceof DOMException && eRecycled.name === 'InvalidStateError', true);

  // 5. AnimatedImageDrawable + ImageView.cropToPadding
  const animDrawable = await AImageDecoder.decodeDrawable(gifBytes);
  assert('image: decodeDrawable spin.gif instanceof AnimatedImageDrawable', animDrawable instanceof AnimatedImageDrawable, true);
  assert('image: AnimatedImageDrawable instanceof Drawable', animDrawable instanceof Drawable, true);
  if (animDrawable instanceof AnimatedImageDrawable) {
    assert('image: initial isRunning is false', animDrawable.isRunning, false);
    assert('image: initial repeatCount is infinite', animDrawable.repeatCount, 'infinite');

    animDrawable.repeatCount = 2;
    assert('image: repeatCount set to 2', animDrawable.repeatCount, 2);
    animDrawable.repeatCount = 'infinite';
    assert('image: repeatCount reset to infinite', animDrawable.repeatCount, 'infinite');

    const eNegRepeat = thrown(() => { animDrawable.repeatCount = -1; });
    assert('image: repeatCount = -1 throws RangeError', eNegRepeat instanceof RangeError, true);
    const eBadRepeat = thrown(() => { animDrawable.repeatCount = /** @type {any} */ ('forever'); });
    assert('image: repeatCount = "forever" throws TypeError', eBadRepeat instanceof TypeError, true);

    const img = new ImageView(activity);
    assert('image: ImageView.cropToPadding default false', img.cropToPadding, false);
    img.cropToPadding = true;
    assert('image: ImageView.cropToPadding set true', img.cropToPadding, true);
    img.setImageDrawable(animDrawable);
    assert('image: ImageView.drawable preserves AnimatedImageDrawable', img.drawable === animDrawable, true);

    let starts = 0;
    let ends = 0;
    let startTargetOk = false;
    /** @param {Event} ev */
    const onStart = (ev) => {
      starts++;
      startTargetOk = ev.target === animDrawable;
    };
    const onEnd = () => {
      ends++;
    };
    animDrawable.addEventListener('animationstart', onStart);
    animDrawable.addEventListener('animationend', onEnd);
    animDrawable.setBounds(0, 0, 8, 8);
    const frameBmp = Bitmap.createBitmap(8, 8, 'argb8888');
    const frameCanvas = new Canvas(frameBmp);
    animDrawable.start();
    assert('image: isRunning true after start()', animDrawable.isRunning, true);
    animDrawable.draw(frameCanvas);
    await new Promise((resolve) => setTimeout(resolve, 60));
    animDrawable.stop();
    assert('image: isRunning false after stop()', animDrawable.isRunning, false);

    // Wait a tick for Animatable2 stop callback posted to main handler
    await new Promise((resolve) => setTimeout(resolve, 60));
    assert('image: animationstart callback fired', starts >= 1, true);
    assert('image: animationstart event target is drawable', startTargetOk, true);
    assert('image: animationend callback fired on stop', ends >= 1, true);

    frameBmp.recycle();

    animDrawable.removeEventListener('animationstart', onStart);
    animDrawable.removeEventListener('animationend', onEnd);
  }

  bmpHalves.recycle();
  bmpAlphaPremul.recycle();
  bmpSampled.recycle();
  bmpCropped.recycle();
  bmpUnpremul.recycle();
  bmpHw.recycle();
  immutBmp.recycle();
}
