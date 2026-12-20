// UIImage's four ways to get an image, UIImageView, and network images loaded with fetch.

/** @param {import("../main.js").StepContext} ctx */
export function stepImage(ctx) {
  const { assert } = ctx;
  const host = ctx.section('UIImage / UIImageView：居中、填满、九宫格、着色、网络图', 180);

  // ===== Images =====
  console.log('  --- UIImage ---');
  {
    // 1. A plain file in the bundle. JS/ is a folder reference, so the directory structure goes
    //    into the bundle as is, and the name includes the path. Measured: imageNamed accepts
    //    subdirectories (but doesn't search recursively).
    const dot = UIImage.imageNamed('JS/assets/dot');
    if (dot === null) {
      console.log('  ✗ JS/assets/dot 没找到');
    } else {
      // size is in **points**: the three files are 10/20/30 pixels, and all should read 10x10
      assert('size 是点，不随倍率变', dot.size.width + 'x' + dot.size.height, '10x10');
      assert('@2x/@3x 被自动选中（倍率 > 1）', dot.scale > 1, true);
      assert('像素 = size × scale', dot.size.width * dot.scale >= 20, true);
      assert('普通图片不是 symbol', dot.isSymbolImage, false);
      assert('方向默认朝上', dot.imageOrientation, 'up');
      assert('普通图片没有九宫格边距', dot.capInsets.top, 0);
      assert('静态图 duration 为 0', dot.duration, 0);
    }

    // 2. Not found is a **valid answer**: returns null instead of throwing
    assert('名字不存在返回 null', UIImage.imageNamed('根本没有这张图'), null);
    assert('路径读不到也返回 null',
         UIImage.imageWithContentsOfFile('/nonexistent/x.png'), null);

    // 3. SF Symbols: thousands of icons that take no bundle space
    const star = UIImage.systemImageNamed('star.fill');
    assert('SF Symbol 拿得到', star !== null, true);
    if (star) {
      assert('isSymbolImage 为真', star.isSymbolImage, true);
      // Corrected by measurement: an SF Symbol's renderingMode is 'automatic', not
      // 'alwaysTemplate'. "Colored by tintColor" is decided by the **drawing context** and not
      // stored on the image; automatic means exactly "decided where it's used".
      assert('symbol 的渲染模式是 automatic', star.renderingMode, 'automatic');
    }

    // 4. Immutability: these methods return a new image and leave the original alone
    if (star) {
      const originalMode = star.imageWithRenderingMode('alwaysOriginal');
      assert('改渲染模式返回新对象', originalMode === star, false);
      assert('新图的渲染模式变了', originalMode.renderingMode, 'alwaysOriginal');
      assert('原图没被改', star.renderingMode, 'automatic');
    }

    // 5. Nine-slice: the four edges aren't stretched, only the middle. The right way to fill a
    //    large container with a small image.
    const frame = UIImage.imageNamed('JS/assets/frame');
    if (frame === null) {
      console.log('  ✗ JS/assets/frame 没找到');
    } else {
      assert('原图没有 capInsets', frame.capInsets.left, 0);
      const stretchable = frame.resizableImage({
        withCapInsets: new UIEdgeInsets(6, 6, 6, 6),
      });
      assert('九宫格边距读得回来', stretchable.capInsets.left, 6);
      // Corrected by measurement: the single-argument overload resizableImageWithCapInsets:
      // defaults to tile; for stretch, use the overload that takes resizingMode and say so
      // explicitly
      assert('单参重载默认平铺', stretchable.resizingMode, 'tile');
      const tiled = frame.resizableImage({
        withCapInsets: new UIEdgeInsets(6, 6, 6, 6),
        resizingMode: 'stretch',
      });
      assert('显式指定 stretch 才拉伸', tiled.resizingMode, 'stretch');
      // Plain objects are accepted too (wide on write, narrow on read)
      const fromPlainObject = frame.resizableImage({
        withCapInsets: { top: 2, left: 3, bottom: 4, right: 5 },
      });
      assert('capInsets 收普通对象', fromPlainObject.capInsets.right, 5);
      assert('读出来的是 UIEdgeInsets',
           fromPlainObject.capInsets instanceof UIEdgeInsets, true);
    }

    // 6. A misspelled enum must throw, neither silently ignored nor falling back to the default
    try {
      // @ts-expect-error 'template' isn't a valid rendering mode
      star.imageWithRenderingMode('template');
      console.log('  ✗ 枚举写错居然通过了');
    } catch (err) {
      console.log('  ✓ 渲染模式写错被拒:', err.message);
    }

    // 7. Blob → UIImage: the bytes never enter the V8 heap.
    // This uses a hand-made 2x2 PNG; a Blob from fetch takes the same path.
    const pngBytes = new Uint8Array([
      137, 80, 78, 71, 13, 10, 26, 10, 0, 0, 0, 13, 73, 72, 68, 82, 0, 0, 0, 2,
      0, 0, 0, 2, 8, 6, 0, 0, 0, 114, 182, 13, 36, 0, 0, 0, 17, 73, 68, 65, 84,
      120, 218, 99, 248, 127, 144, 253, 63, 8, 51, 192, 24, 0, 101, 94, 11, 25,
      206, 178, 233, 129, 0, 0, 0, 0, 73, 69, 78, 68, 174, 66, 96, 130,
    ]);
    const blob = new Blob([pngBytes], { type: 'image/png' });
    const fromBytes = UIImage.imageWithData(blob);
    assert('Blob 解得出图', fromBytes !== null, true);

    // 8. UIImage → Blob (pngData / jpegData)
    if (fromBytes !== null) {
      const exportedPng = fromBytes.pngData();
      assert('pngData：返回 Blob', exportedPng instanceof Blob, true);
      assert('pngData：type 是 image/png', exportedPng ? exportedPng.type : '', 'image/png');
      assert('pngData：有字节', exportedPng ? exportedPng.size > 8 : false, true);
      if (exportedPng !== null) {
        const roundTripPng = UIImage.imageWithData(exportedPng);
        assert('pngData：导出的 PNG 能重新解回 UIImage',
               roundTripPng !== null && roundTripPng.size.width === 2 && roundTripPng.size.height === 2,
               true);
        exportedPng.arrayBuffer().then((buf) => {
          const head = Array.from(new Uint8Array(buf).slice(0, 8));
          assert('pngData：PNG 文件头', head.join(','), '137,80,78,71,13,10,26,10');
        });
      }

      const exportedJpgDefault = fromBytes.jpegData();
      assert('jpegData：默认参数返回 Blob', exportedJpgDefault instanceof Blob, true);
      assert('jpegData：type 是 image/jpeg', exportedJpgDefault ? exportedJpgDefault.type : '', 'image/jpeg');
      const exportedJpgNull = fromBytes.jpegData(/** @type {any} */ (null));
      assert('jpegData(null)：按默认质量处理', exportedJpgNull instanceof Blob, true);
      const exportedJpgLow = fromBytes.jpegData({ compressionQuality: 0.1 });
      const exportedJpgHigh = fromBytes.jpegData({ compressionQuality: 0.95 });
      assert('jpegData：低质量不大于高质量字节数',
             exportedJpgLow !== null && exportedJpgHigh !== null &&
             exportedJpgLow.size <= exportedJpgHigh.size, true);
      if (exportedJpgHigh !== null) {
        const roundTripJpg = UIImage.imageWithData(exportedJpgHigh);
        assert('jpegData：导出的 JPEG 能重新解回 UIImage',
               roundTripJpg !== null && roundTripJpg.size.width === 2 && roundTripJpg.size.height === 2,
               true);
        exportedJpgHigh.arrayBuffer().then((buf) => {
          const head = new Uint8Array(buf);
          assert('jpegData：JPEG SOI 标记', head[0] === 0xff && head[1] === 0xd8, true);
        });
      }

      const rejects = (/** @type {string} */ label, /** @type {() => unknown} */ fn, /** @type {string} */ name) => {
        try {
          fn();
          assert(label, '没抛', name);
        } catch (err) {
          assert(label, err instanceof Error ? err.name : String(err), name);
        }
      };
      rejects('jpegData：compressionQuality 为负数抛 RangeError',
              () => fromBytes.jpegData({ compressionQuality: -0.1 }), 'RangeError');
      rejects('jpegData：compressionQuality 大于 1 抛 RangeError',
              () => fromBytes.jpegData({ compressionQuality: 1.1 }), 'RangeError');
      rejects('jpegData：compressionQuality 为 NaN 抛 RangeError',
              () => fromBytes.jpegData({ compressionQuality: NaN }), 'RangeError');
      rejects('jpegData：compressionQuality 传字符串抛 TypeError',
              () => fromBytes.jpegData({ compressionQuality: /** @type {any} */ ('high') }), 'TypeError');
    }
    if (fromBytes) {
      assert('没给 scale 时按 1 算', fromBytes.scale, 1);
      assert('2x2 像素、scale 1 → size 2x2',
           fromBytes.size.width + 'x' + fromBytes.size.height, '2x2');
    }
    const atScale2 = UIImage.imageWithData(blob, { scale: 2 });
    assert('给了 scale 之后 size 减半', atScale2 === null ? '?' : atScale2.size.width, 1);
    assert('不是图片的字节返回 null',
         UIImage.imageWithData(new Blob(['这不是图片'])), null);
  }

  // ===== UIImageView =====
  console.log('  --- UIImageView ---');
  {
    const dotImage = UIImage.imageNamed('JS/assets/dot');
    const iv = new UIImageView();
    assert('UIImageView 是 UIView', iv instanceof UIView, true);
    assert('默认没有图', iv.image, null);

    iv.image = dotImage;
    assert('写进去读回来是同一个对象', iv.image === dotImage, true);

    // The intrinsic size is the image size: once Auto Layout is done in step 3c, most of the
    // "proportions don't match" problem goes away by itself
    assert('intrinsicContentSize 等于图片尺寸',
         iv.intrinsicContentSize.width, dotImage === null ? '?' : dotImage.size.width);

    // A small image in a large container: that's up to contentMode, not UIImageView itself
    iv.contentMode = 'scaleAspectFit';
    iv.clipsToBounds = true;      // required with scaleAspectFill, or the overflow draws outside
    assert('contentMode 写入生效', iv.contentMode, 'scaleAspectFit');

    const symbol = UIImage.systemImageNamed('star.fill');
    iv.highlightedImage = symbol;
    assert('highlightedImage 读回来', iv.highlightedImage === symbol, true);
    iv.isHighlighted = true;
    assert('isHighlighted 写入生效', iv.isHighlighted, true);
    iv.isHighlighted = false;
    assert('逐帧动画没在跑', iv.isAnimating, false);

    // On screen: on the left, original size centered (a small image shouldn't be scaled up); on the
    // right, aspect-filled with the overflow clipped
    const centeredView = new UIImageView();
    centeredView.image = dotImage;
    centeredView.contentMode = 'center';
    centeredView.backgroundColor = UIColor.secondarySystemBackgroundColor;
    centeredView.frame = new CGRect(16, 0, 100, 60);
    host.addSubview(centeredView);

    const fillView = new UIImageView();
    fillView.image = dotImage;
    fillView.contentMode = 'scaleAspectFill';
    fillView.clipsToBounds = true;
    fillView.frame = new CGRect(132, 0, 100, 60);
    host.addSubview(fillView);

    // Nine-slice fill: a 20pt frame image stretched to 100x60 with undistorted corners
    const nineSliceView = new UIImageView();
    const frameImage = UIImage.imageNamed('JS/assets/frame');
    if (frameImage) {
      nineSliceView.image = frameImage.resizableImage({
        withCapInsets: new UIEdgeInsets(6, 6, 6, 6),
      });
    }
    nineSliceView.frame = new CGRect(248, 0, 100, 60);
    host.addSubview(nineSliceView);

    // Template image + tintColor: the same symbol recolored
    const tintedView = new UIImageView();
    tintedView.image = symbol;
    tintedView.tintColor = UIColor.systemPinkColor;
    tintedView.contentMode = 'scaleAspectFit';
    tintedView.frame = new CGRect(16, 70, 60, 40);
    host.addSubview(tintedView);
    assert('tintColor 读回来是同一个 UIColor 对象', tintedView.tintColor === UIColor.systemPinkColor, true);
    let imageTintError = '没抛';
    try {
      tintedView.tintColor = /** @type {any} */ ('systemPink');
    } catch (err) {
      imageTintError = err instanceof Error ? err.name : String(err);
    }
    assert('UIImageView.tintColor 传字符串抛 TypeError', imageTintError, 'TypeError');

    // Background decoding: decoding normally happens at draw time (on the main thread); this moves
    // it to the background
    if (dotImage) {
      dotImage.prepareForDisplay().then((ready) => {
        assert('prepareForDisplay 给回一张图', ready !== null, true);
        assert('解好的图尺寸不变',
             ready === null ? '?' : ready.size.width, dotImage.size.width);
      });
      dotImage.prepareThumbnail(new CGSize(5, 5)).then((thumbnail) => {
        assert('prepareThumbnail 给回一张图', thumbnail !== null, true);
      });
    }
  }

  // ===== A real network image: fetch → Blob → UIImage =====
  //
  // This is the direct payoff of step 6 (fetch / Blob): after the bytes come down from NSURLSession
  // they stay in native NSData all the way, become a UIImage and go on screen, **never entering the
  // V8 heap**.
  // The JS side only ever holds two handles.
  const remoteView = new UIImageView();
  remoteView.contentMode = 'scaleAspectFill';
  remoteView.clipsToBounds = true;
  remoteView.backgroundColor = UIColor.secondarySystemBackgroundColor;
  remoteView.frame = new CGRect(92, 70, 160, 110);
  host.addSubview(remoteView);

  (async () => {
    const imageURL = 'https://picsum.photos/200/200?random=1';
    console.log('  --- 网络图片 ---');
    const t0 = Date.now();
    try {
      const res = await fetch(imageURL);
      assert('HTTP 状态', res.ok, true);
      const blob = await res.blob();
      console.log('  ✓ 下载完成', blob.size, '字节，type =', blob.type,
                  '，耗时', Date.now() - t0, 'ms');

      const img = UIImage.imageWithData(blob);
      if (img === null) {
        console.log('  ✗ 字节解不成图片');
        return;
      }
      assert('网络图解出来了', img.size.width + 'x' + img.size.height, '200x200');
      assert('没给 scale，按 1 算', img.scale, 1);

      // Decode in the background before going on screen. 200x200 wouldn't really drop frames, but
      // large images must do this: otherwise decoding happens at first draw, which is on the main
      // thread.
      const ready = await img.prepareForDisplay();
      assert('后台解码后尺寸不变',
           ready === null ? '?' : ready.size.width, 200);
      remoteView.image = ready ?? img;
      console.log('  ✓ 网络图已上屏，全程', Date.now() - t0, 'ms（字节没进过 V8 堆）');
    } catch (err) {
      // No network means no network: say so clearly instead of pretending it passed
      console.log('  ! 网络图片这一段没跑成:', err.message,
                  '（需要能访问 picsum.photos）');
    }
  })();
}
