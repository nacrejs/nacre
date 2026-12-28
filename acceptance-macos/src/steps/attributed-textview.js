import { assert, caught } from '../support.js';

export async function stepAttributedTextView() {
  console.log('--- NSAttributedString, NSParagraphStyle, NSShadow, NSText, NSTextView ---');

  try {
    // 1. NSShadow & NSParagraphStyle
    const shadow = new NSShadow();
    shadow.shadowOffset = new CGSize(2, -3);
    shadow.shadowBlurRadius = 4;
    shadow.shadowColor = NSColor.blackColor;
    assert('shadow.shadowOffset.width', shadow.shadowOffset.width, 2);
    assert('shadow.shadowBlurRadius', shadow.shadowBlurRadius, 4);
    assert('shadow.shadowColor is NSColor', shadow.shadowColor instanceof NSColor, true);
    assert(
      'shadow.shadowBlurRadius rejects < 0',
      caught(() => { shadow.shadowBlurRadius = -1; }) instanceof RangeError,
      true
    );

    const defPs = NSParagraphStyle.defaultParagraphStyle;
    assert('NSParagraphStyle.defaultParagraphStyle', defPs instanceof NSParagraphStyle, true);
    const mps = new NSMutableParagraphStyle();
    assert('mps instanceof NSParagraphStyle', mps instanceof NSParagraphStyle, true);
    mps.alignment = 'center';
    mps.lineBreakMode = 'byWordWrapping';
    mps.lineSpacing = 6;
    mps.paragraphSpacing = 8;
    mps.paragraphSpacingBefore = 2;
    mps.firstLineHeadIndent = 10;
    mps.headIndent = 4;
    mps.tailIndent = -4;
    mps.minimumLineHeight = 14;
    mps.maximumLineHeight = 28;
    mps.lineHeightMultiple = 1.25;
    mps.baseWritingDirection = 'leftToRight';
    assert('mps.alignment', mps.alignment, 'center');
    assert('mps.lineSpacing', mps.lineSpacing, 6);
    assert('mps.lineHeightMultiple', mps.lineHeightMultiple, 1.25);
    assert('mps.baseWritingDirection', mps.baseWritingDirection, 'leftToRight');
    assert(
      'mps.lineSpacing rejects < 0',
      caught(() => { mps.lineSpacing = -2; }) instanceof RangeError,
      true
    );
    const frozenPs = mps.copy();
    assert('mps.copy() instanceof NSParagraphStyle', frozenPs instanceof NSParagraphStyle, true);

    // 2. NSAttributedString & NSMutableAttributedString
    const font = NSFont.systemFontOfSize(14);
    const attr = new NSAttributedString('Hello macOS 🌟', {
      attributes: {
        font,
        foregroundColor: NSColor.redColor,
        paragraphStyle: frozenPs,
        shadow,
        underlineStyle: ['single'],
        kern: 1.5,
      },
    });
    assert('attr instanceof NSAttributedString', attr instanceof NSAttributedString, true);
    assert('attr.string', attr.string, 'Hello macOS 🌟');
    assert('attr.length (UTF-16)', attr.length, 'Hello macOS 🌟'.length);
    const sub = attr.attributedSubstringFromRange(new NSRange(0, 5));
    assert('attributedSubstringFromRange string', sub.string, 'Hello');
    assert(
      'attributedSubstringFromRange out of bounds throws RangeError',
      caught(() => attr.attributedSubstringFromRange(new NSRange(0, 999))) instanceof RangeError,
      true
    );

    const mattr = new NSMutableAttributedString('Start');
    assert('mattr instanceof NSMutableAttributedString', mattr instanceof NSMutableAttributedString, true);
    assert('mattr instanceof NSAttributedString', mattr instanceof NSAttributedString, true);
    mattr.appendAttributedString(new NSAttributedString(' End'));
    assert('mattr.appendAttributedString', mattr.string, 'Start End');
    mattr.insertAttributedString(new NSAttributedString('Mid '), { atIndex: 6 });
    assert('mattr.insertAttributedString', mattr.string, 'Start Mid End');
    mattr.replaceCharactersInRange(new NSRange(6, 3), { withString: 'CENTER' });
    assert('mattr.replaceCharactersInRange withString', mattr.string, 'Start CENTER End');
    mattr.deleteCharactersInRange(new NSRange(5, 7));
    assert('mattr.deleteCharactersInRange', mattr.string, 'Start End');
    mattr.addAttribute('foregroundColor', { value: NSColor.blueColor, range: new NSRange(0, 5) });
    mattr.addAttributes({ kern: 2, underlineStyle: ['double'] }, { range: new NSRange(0, 5) });
    mattr.removeAttribute('kern', { range: new NSRange(0, 5) });
    mattr.setAttributes({ font }, { range: new NSRange(6, 3) });

    // NSTextField & NSButton attributed text properties
    const tf = new NSTextField();
    tf.attributedStringValue = attr;
    assert('tf.attributedStringValue.string', tf.attributedStringValue.string, 'Hello macOS 🌟');
    tf.placeholderAttributedString = new NSAttributedString('Hint');
    assert('tf.placeholderAttributedString', tf.placeholderAttributedString ? tf.placeholderAttributedString.string : '', 'Hint');

    const btn = new NSButton();
    btn.attributedTitle = new NSAttributedString('Rich Button');
    assert('btn.attributedTitle.string', btn.attributedTitle.string, 'Rich Button');

    // 3. NSText & NSTextView
    assert('new NSText() throws TypeError', caught(() => new /** @type {any} */ (NSText)()) instanceof TypeError, true);
    const tv = new NSTextView(new CGRect(0, 0, 300, 180));
    assert('tv instanceof NSTextView', tv instanceof NSTextView, true);
    assert('tv instanceof NSText', tv instanceof NSText, true);
    assert('tv instanceof NSView', tv instanceof NSView, true);

    tv.string = 'Line 1\nLine 2';
    tv.isEditable = true;
    tv.isSelectable = true;
    tv.isRichText = true;
    tv.allowsUndo = true;
    tv.usesFindBar = true;
    tv.isIncrementalSearchingEnabled = true;
    tv.drawsBackground = true;
    tv.backgroundColor = NSColor.controlBackgroundColor;
    tv.textColor = NSColor.labelColor;
    tv.insertionPointColor = NSColor.systemBlueColor;
    tv.font = font;
    tv.alignment = 'left';
    tv.isAutomaticQuoteSubstitutionEnabled = false;
    tv.isAutomaticDashSubstitutionEnabled = false;
    tv.isVerticallyResizable = true;
    tv.isHorizontallyResizable = false;
    tv.minSize = new CGSize(0, 40);
    tv.maxSize = new CGSize(1000, 10000);

    assert('tv.string', tv.string, 'Line 1\nLine 2');
    assert('tv.allowsUndo', tv.allowsUndo, true);
    assert('tv.usesFindBar', tv.usesFindBar, true);
    assert('tv.isIncrementalSearchingEnabled', tv.isIncrementalSearchingEnabled, true);
    assert('tv.isAutomaticQuoteSubstitutionEnabled', tv.isAutomaticQuoteSubstitutionEnabled, false);
    assert('tv.textStorage is NSMutableAttributedString', tv.textStorage instanceof NSMutableAttributedString, true);

    const win = new NSWindow(new CGRect(0, 0, 320, 200), { styleMask: ['titled', 'closable'], backing: 'buffered', defer: false });
    /** @type {NSView} */ (win.contentView).addSubview(tv);
    win.makeKeyAndOrderFront(null);
    win.makeFirstResponder(tv);

    let changes = 0;
    let selChanges = 0;
    tv.addEventListener('change', () => { changes++; });
    tv.addEventListener('selectionchange', () => { selChanges++; });
    tv.addEventListener('didbeginediting', () => {});
    tv.addEventListener('didendediting', () => {});

    tv.setSelectedRange(new NSRange(6, 0));
    assert('tv.selectedRange.location === 6', tv.selectedRange.location, 6);
    tv.insertText(' (edited)', { replacementRange: new NSRange(6, 0) });
    await new Promise((r) => setTimeout(r, 20));
    assert('tv.string after insertText', tv.string, 'Line 1 (edited)\nLine 2');
    assert('tv selectionchange or change fired', selChanges >= 1 || changes >= 1, true);
    win.close();
  } catch (err) {
    assert('stepAttributedTextView unexpected failure: ' + (err instanceof Error ? err.message : String(err)), false, true);
  }
}
