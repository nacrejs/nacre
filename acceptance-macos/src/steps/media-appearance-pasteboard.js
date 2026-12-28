import { assert, caught } from '../support.js';

export async function stepMediaAppearancePasteboard() {
  console.log('--- NSImage, NSImageView, NSCursor(image), NSPasteboard, NSAppearance, NSColorSpace ---');

  try {
    // 1. NSImage & NSImageView & NSCursor(image)
    assert('new NSImage() throws TypeError', caught(() => new /** @type {any} */ (NSImage)()) instanceof TypeError, true);
    assert('NSImage.imageNamed missing returns null', NSImage.imageNamed('NoSuchImage_Nacre_999'), null);

    const sym = NSImage.imageWithSystemSymbolName('star.fill', { accessibilityDescription: 'Star' });
    assert('NSImage.imageWithSystemSymbolName returns NSImage', sym instanceof NSImage, true);
    assert('NSImage.imageWithSystemSymbolName missing returns null', NSImage.imageWithSystemSymbolName('no.such.symbol.nacre.999'), null);

    if (sym) {
      assert('sym.isValid', sym.isValid, true);
      assert('sym.size is CGSize', sym.size instanceof CGSize, true);
      const prevTemplate = sym.isTemplate;
      sym.isTemplate = !prevTemplate;
      assert('sym.isTemplate toggled', sym.isTemplate, !prevTemplate);
      sym.isTemplate = prevTemplate;

      const tiff = sym.TIFFRepresentation;
      assert('sym.TIFFRepresentation is Blob', tiff instanceof Blob, true);
      if (tiff) {
        assert('tiff.size > 0', tiff.size > 0, true);
        const fromData = NSImage.imageWithData(tiff);
        assert('NSImage.imageWithData returns NSImage', fromData instanceof NSImage, true);

        const tmpPath = application.fileSystem.temporary + '/nacre-test-image-' + Date.now() + '.tiff';
        await application.fileSystem.writeBytes(tmpPath, tiff);
        const fromFile = NSImage.imageWithContentsOfFile(tmpPath);
        assert('NSImage.imageWithContentsOfFile returns NSImage', fromFile instanceof NSImage, true);
        await application.fileSystem.remove(tmpPath);
      }

      assert('NSImage.imageWithContentsOfFile missing returns null', NSImage.imageWithContentsOfFile('/no/such/path/nacre.png'), null);
      assert('NSImage.imageWithData invalid bytes returns null', NSImage.imageWithData(new Blob(['not-an-image'])), null);

      const customCursor = new NSCursor(sym, { hotSpot: new CGPoint(4, 5) });
      assert('customCursor instanceof NSCursor', customCursor instanceof NSCursor, true);
      assert('customCursor.hotSpot.x', customCursor.hotSpot.x, 4);
      assert('customCursor.hotSpot.y', customCursor.hotSpot.y, 5);
      assert('customCursor.image is NSImage', customCursor.image instanceof NSImage, true);
    }

    assert(
      'new NSCursor invalid args throws',
      caught(() => new NSCursor(/** @type {any} */ ({}), { hotSpot: new CGPoint(0, 0) })) instanceof TypeError,
      true
    );

    const imgView = new NSImageView(new CGRect(0, 0, 64, 64));
    assert('imgView instanceof NSImageView', imgView instanceof NSImageView, true);
    assert('imgView instanceof NSControl', imgView instanceof NSControl, true);
    imgView.image = sym;
    assert('imgView.image === sym', imgView.image, sym);
    imgView.isEditable = true;
    imgView.imageScaling = 'scaleAxesIndependently';
    imgView.imageAlignment = 'alignTopLeft';
    imgView.imageFrameStyle = 'grayBezel';
    imgView.contentTintColor = NSColor.systemBlueColor;
    imgView.animates = true;
    imgView.allowsCutCopyPaste = false;
    assert('imgView.isEditable', imgView.isEditable, true);
    assert('imgView.imageScaling', imgView.imageScaling, 'scaleAxesIndependently');
    assert('imgView.imageAlignment', imgView.imageAlignment, 'alignTopLeft');
    assert('imgView.imageFrameStyle', imgView.imageFrameStyle, 'grayBezel');
    assert('imgView.animates', imgView.animates, true);
    assert('imgView.allowsCutCopyPaste', imgView.allowsCutCopyPaste, false);
    imgView.image = null;
    assert('imgView.image cleared', imgView.image, null);

    // 2. NSPasteboard (using unique private pasteboard to preserve user clipboard)
    assert('new NSPasteboard() throws TypeError', caught(() => new /** @type {any} */ (NSPasteboard)()) instanceof TypeError, true);
    assert('NSPasteboard.generalPasteboard is NSPasteboard', NSPasteboard.generalPasteboard instanceof NSPasteboard, true);

    const pb = NSPasteboard.pasteboardWithUniqueName();
    assert('pb instanceof NSPasteboard', pb instanceof NSPasteboard, true);
    assert('typeof pb.name === string', typeof pb.name === 'string' && pb.name.length > 0, true);
    const samePb = NSPasteboard.pasteboardWithName(pb.name);
    assert('NSPasteboard.pasteboardWithName matches name', samePb.name, pb.name);

    const c0 = pb.changeCount;
    const c1 = pb.clearContents();
    assert('clearContents returns updated changeCount >= c0', c1 >= c0, true);
    assert('setString UTF-8', pb.setString('Hello 剪贴板', { forType: 'public.utf8-plain-text' }), true);
    assert('stringForType reads back', pb.stringForType('public.utf8-plain-text'), 'Hello 剪贴板');
    assert('availableTypeFromArray finds match', pb.availableTypeFromArray(['public.png', 'public.utf8-plain-text']), 'public.utf8-plain-text');
    assert('pb.types includes utf8', Array.isArray(pb.types) && pb.types.includes('public.utf8-plain-text'), true);

    pb.clearContents();
    const rawBlob = new Blob([new Uint8Array([1, 2, 3, 4])]);
    assert('setData Blob', pb.setData(rawBlob, { forType: 'com.nacre.test.bytes' }), true);
    const gotBlob = pb.dataForType('com.nacre.test.bytes');
    assert('dataForType returns Blob', gotBlob instanceof Blob, true);
    if (gotBlob) {
      const bytes = new Uint8Array(await gotBlob.arrayBuffer());
      assert('dataForType byte length', bytes.length, 4);
      assert('dataForType byte[2]', bytes[2], 3);
    }

    pb.clearContents();
    assert('setPropertyList object', pb.setPropertyList({ k: 'v', n: 42 }, { forType: 'com.nacre.test.plist' }), true);
    const gotPlist = /** @type {any} */ (pb.propertyListForType('com.nacre.test.plist'));
    assert('propertyListForType k', gotPlist && gotPlist.k, 'v');
    assert('propertyListForType n', gotPlist && gotPlist.n, 42);

    pb.clearContents();
    assert('writeObjects NSString & URL', pb.writeObjects(['alpha', new URL('https://nacrejs.dev/docs')]), true);
    const objs = pb.readObjectsForClasses(['NSString', 'NSURL']);
    assert('readObjectsForClasses returns array', Array.isArray(objs) && objs.length >= 1, true);
    assert('readObjectsForClasses includes alpha', Array.isArray(objs) && objs.includes('alpha'), true);

    // 3. NSAppearance & NSColorSpace & NSColor / NSFont additions
    assert('new NSAppearance() throws TypeError', caught(() => new /** @type {any} */ (NSAppearance)()) instanceof TypeError, true);
    const dark = NSAppearance.appearanceNamed('darkAqua');
    const aqua = NSAppearance.appearanceNamed('aqua');
    assert('NSAppearance.appearanceNamed darkAqua', dark instanceof NSAppearance, true);
    assert('dark.name', dark ? dark.name : '', 'darkAqua');
    assert('typeof dark.allowsVibrancy === boolean', dark ? typeof dark.allowsVibrancy : '', 'boolean');
    assert('NSAppearance.currentDrawingAppearance is NSAppearance', NSAppearance.currentDrawingAppearance instanceof NSAppearance, true);
    if (dark) {
      assert('dark.bestMatchFromAppearancesWithNames', dark.bestMatchFromAppearancesWithNames(['aqua', 'darkAqua']), 'darkAqua');
    }

    assert('application.effectiveAppearance is NSAppearance', application.effectiveAppearance instanceof NSAppearance, true);
    application.appearance = dark;
    assert('application.appearance = dark', application.appearance ? application.appearance.name : '', 'darkAqua');
    application.appearance = null;
    assert('application.appearance reset null', application.appearance, null);

    const onAppearance = () => {};
    application.addEventListener('effectiveappearancechange', onAppearance);
    application.removeEventListener('effectiveappearancechange', onAppearance);
    assert('application effectiveappearancechange subscribes cleanly', true, true);

    const win = new NSWindow(new CGRect(0, 0, 200, 160), { styleMask: ['titled'], backing: 'buffered', defer: false });
    win.appearance = dark;
    assert('win.appearance = dark', win.appearance ? win.appearance.name : '', 'darkAqua');
    assert('win.effectiveAppearance.name', win.effectiveAppearance.name, 'darkAqua');
    const view = new NSView(new CGRect(0, 0, 50, 50));
    view.appearance = aqua;
    assert('view.appearance = aqua', view.appearance ? view.appearance.name : '', 'aqua');
    assert('view.effectiveAppearance.name', view.effectiveAppearance.name, 'aqua');
    win.close();

    assert('new NSColorSpace() throws TypeError', caught(() => new /** @type {any} */ (NSColorSpace)()) instanceof TypeError, true);
    const srgb = NSColorSpace.sRGBColorSpace;
    const p3 = NSColorSpace.displayP3ColorSpace;
    assert('NSColorSpace.sRGBColorSpace is NSColorSpace', srgb instanceof NSColorSpace, true);
    assert('NSColorSpace.displayP3ColorSpace is NSColorSpace', p3 instanceof NSColorSpace, true);
    assert('srgb.numberOfColorComponents === 3', srgb.numberOfColorComponents, 3);
    assert('typeof srgb.localizedName === string', typeof srgb.localizedName === 'string', true);

    const p3c = NSColor.colorWithDisplayP3Red(0.8, { green: 0.2, blue: 0.4, alpha: 0.5 });
    const white = NSColor.colorWithWhite(0.5, { alpha: 0.75 });
    const alphaC = NSColor.redColor.colorWithAlphaComponent(0.3);
    const blended = NSColor.blackColor.blendedColorWithFraction(0.5, { ofColor: NSColor.whiteColor });
    assert('colorWithDisplayP3Red returns NSColor', p3c instanceof NSColor, true);
    assert('colorWithWhite returns NSColor', white instanceof NSColor, true);
    assert('colorWithAlphaComponent returns NSColor', alphaC instanceof NSColor, true);
    assert('blendedColorWithFraction returns NSColor', blended instanceof NSColor, true);

    const conv = NSColor.systemBlueColor.colorUsingColorSpace(srgb);
    assert('colorUsingColorSpace returns NSColor', conv instanceof NSColor, true);
    if (conv) {
      assert('conv.alphaComponent === 1', conv.alphaComponent, 1);
      assert('conv.blueComponent > conv.redComponent', conv.blueComponent > conv.redComponent, true);
    }
    assert(
      'reading redComponent on dynamic catalog color throws TypeError',
      caught(() => NSColor.labelColor.redComponent) instanceof TypeError,
      true
    );

    const fSemi = NSFont.systemFontOfSize(16, { weight: 'semibold' });
    assert('NSFont.systemFontOfSize with weight returns NSFont', fSemi instanceof NSFont, true);
    assert('fSemi.pointSize === 16', fSemi.pointSize, 16);
  } catch (err) {
    assert('stepMediaAppearancePasteboard unexpected failure: ' + (err instanceof Error ? err.message : String(err)), false, true);
  }
}
