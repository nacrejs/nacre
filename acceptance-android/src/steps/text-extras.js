// Acceptance step for Typeface, View.textAlignment, TextView/EditText extended
// layout and styling properties, and SpannableStringBuilder / 9 span classes.

/** @param {() => unknown} fn */
function thrown(fn) {
  try {
    fn();
    return null;
  } catch (err) {
    return err;
  }
}

/**
 * @param {{ assert: (name: string, actual: unknown, expected: unknown) => void, activity?: Activity }} ctx
 */
export async function stepTextExtras(ctx) {
  const { assert, activity } = ctx;
  if (!activity) return;

  // 1. Typeface
  assert('textExtras: new Typeface() throws TypeError', thrown(() => new /** @type {any} */ (Typeface)()) instanceof TypeError, true);
  assert('textExtras: Typeface.DEFAULT instanceof Typeface', Typeface.DEFAULT instanceof Typeface, true);
  const boldSerif = Typeface.create(Typeface.SERIF, { weight: 700, italic: true });
  assert('textExtras: Typeface.create weight=700 italic=true', boldSerif.weight === 700 && boldSerif.isItalic === true, true);
  assert('textExtras: Typeface.create invalid weight throws RangeError',
    thrown(() => Typeface.create('sans-serif', { weight: 2000 })) instanceof RangeError,
    true);

  const customTf = Typeface.createFromAsset('fonts/tall.ttf');
  assert('textExtras: Typeface.createFromAsset instanceof Typeface', customTf instanceof Typeface, true);
  assert('textExtras: Typeface.createFromFile relative path throws TypeError',
    thrown(() => Typeface.createFromFile('fonts/tall.ttf')) instanceof TypeError,
    true);

  // 2. View.textAlignment + TextView extended properties
  const tv = new TextView(activity);
  tv.textAlignment = 'center';
  assert('textExtras: View.textAlignment center roundtrip', tv.textAlignment, 'center');
  assert('textExtras: invalid textAlignment throws TypeError',
    thrown(() => { tv.textAlignment = /** @type {any} */ ('middle'); }) instanceof TypeError,
    true);

  tv.typeface = boldSerif;
  assert('textExtras: tv.typeface === boldSerif', tv.typeface === boldSerif, true);
  tv.textSize = 48;
  assert('textExtras: tv.textSize === 48', tv.textSize, 48);
  assert('textExtras: tv.textSize = -1 throws RangeError',
    thrown(() => { tv.textSize = -1; }) instanceof RangeError,
    true);

  tv.letterSpacing = 0.125;
  assert('textExtras: tv.letterSpacing', Math.abs(tv.letterSpacing - 0.125) < 0.001, true);
  tv.lineHeight = 64;
  assert('textExtras: tv.lineHeight === 64', tv.lineHeight, 64);
  tv.setLineSpacing(4, 1.25);
  assert('textExtras: lineSpacingExtra=4 multiplier=1.25', tv.lineSpacingExtra === 4 && Math.abs(tv.lineSpacingMultiplier - 1.25) < 0.001, true);

  tv.minLines = 2;
  tv.minEms = 3;
  tv.maxEms = 12;
  assert('textExtras: minLines/minEms/maxEms roundtrip',
    tv.minLines === 2 && tv.minEms === 3 && tv.maxEms === 12,
    true);
  tv.minWidth = 100;
  tv.maxWidth = 800;
  assert('textExtras: minWidth/maxWidth roundtrip',
    tv.minWidth === 100 && tv.maxWidth === 800,
    true);
  tv.setEms(6);

  tv.textColor = Color.BLUE;
  tv.hintTextColor = Color.GRAY;
  tv.linkTextColor = Color.RED;
  assert('textExtras: textColor/hintTextColor/linkTextColor roundtrip',
    tv.textColor === Color.BLUE && tv.hintTextColor === Color.GRAY && tv.linkTextColor === Color.RED,
    true);

  tv.setShadowLayer(4, 2, 3, Color.BLACK);
  assert('textExtras: textShadow roundtrip',
    tv.textShadow.radius === 4 && tv.textShadow.dx === 2 && tv.textShadow.dy === 3 && tv.textShadow.color === Color.BLACK,
    true);
  tv.clearShadowLayer();
  assert('textExtras: clearShadowLayer sets radius=0', tv.textShadow.radius, 0);

  tv.autoSize = { min: 16, max: 40, step: 4 };
  assert('textExtras: autoSize uniform roundtrip',
    tv.autoSize !== null && 'min' in tv.autoSize && tv.autoSize.min === 16 && tv.autoSize.max === 40 && tv.autoSize.step === 4,
    true);
  tv.autoSize = { sizes: [18, 24, 32] };
  assert('textExtras: autoSize presets roundtrip',
    tv.autoSize !== null && 'sizes' in tv.autoSize && tv.autoSize.sizes.join(',') === '18,24,32',
    true);
  tv.autoSize = null;
  assert('textExtras: autoSize null resets', tv.autoSize, null);
  assert('textExtras: autoSize min >= max throws RangeError',
    thrown(() => { tv.autoSize = { min: 40, max: 20, step: 2 }; }) instanceof RangeError,
    true);

  tv.breakStrategy = 'balanced';
  tv.hyphenationFrequency = 'full';
  tv.justificationMode = 'interWord';
  assert('textExtras: break/hyphenation/justification roundtrip',
    tv.breakStrategy === 'balanced' && tv.hyphenationFrequency === 'full' && tv.justificationMode === 'interWord',
    true);
  if (Build.VERSION.SDK_INT >= 33) {
    tv.lineBreakStyle = 'strict';
    tv.lineBreakWordStyle = 'phrase';
    assert('textExtras: lineBreakStyle/WordStyle roundtrip (API 33+)',
      tv.lineBreakStyle === 'strict' && tv.lineBreakWordStyle === 'phrase',
      true);
  }

  tv.textLocales = ['zh-CN', 'en-US'];
  assert('textExtras: textLocales roundtrip', tv.textLocales !== null && tv.textLocales.join(',').startsWith('zh-CN'), true);
  assert('textExtras: empty textLocales throws RangeError',
    thrown(() => { tv.textLocales = []; }) instanceof RangeError,
    true);

  tv.marqueeRepeatLimit = -1;
  tv.textScaleX = 1.25;
  tv.isElegantTextHeight = true;
  tv.isFallbackLineSpacing = false;
  tv.selectAllOnFocus = true;
  tv.linksClickable = false;
  assert('textExtras: boolean & float TextView flags',
    tv.marqueeRepeatLimit === -1 && Math.abs(tv.textScaleX - 1.25) < 0.001 &&
    tv.isFallbackLineSpacing === false && tv.selectAllOnFocus === true && tv.linksClickable === false,
    true);

  const cursorCd = new ColorDrawable(Color.GREEN);
  tv.textCursorDrawable = cursorCd;
  assert('textExtras: textCursorDrawable roundtrip', tv.textCursorDrawable === cursorCd, true);

  // 3. EditText extended properties
  const et = new EditText(activity);
  et.text = 'hello world';
  et.maxLength = 20;
  assert('textExtras: et.maxLength === 20', et.maxLength, 20);
  et.maxLength = null;
  assert('textExtras: et.maxLength === null', et.maxLength, null);
  et.isCursorVisible = false;
  et.showSoftInputOnFocus = false;
  et.selection = { start: 2, end: 5 };
  assert('textExtras: et.selection = {2, 5}', et.selection.start === 2 && et.selection.end === 5, true);
  assert('textExtras: et.selection start > end throws RangeError',
    thrown(() => { et.selection = { start: 6, end: 2 }; }) instanceof RangeError,
    true);
  et.imeHintLocales = ['ja-JP'];
  assert('textExtras: et.imeHintLocales === ["ja-JP"]', et.imeHintLocales !== null && et.imeHintLocales[0] === 'ja-JP', true);

  // 4. SpannableStringBuilder & 9 Span classes
  const fgSpan = new ForegroundColorSpan(Color.RED);
  const bgSpan = new BackgroundColorSpan(Color.YELLOW);
  const absSpan = new AbsoluteSizeSpan(24, true);
  const relSpan = new RelativeSizeSpan(1.5);
  const styleSpan = new StyleSpan('boldItalic');
  const ulSpan = new UnderlineSpan();
  const stSpan = new StrikethroughSpan();
  const tfSpan = new TypefaceSpan(boldSerif);
  const clickSpan = new ClickableSpan({ color: Color.BLUE, isUnderlineText: false });

  assert('textExtras: ForegroundColorSpan.color === RED', fgSpan.color, Color.RED);
  assert('textExtras: BackgroundColorSpan.color === YELLOW', bgSpan.color, Color.YELLOW);
  assert('textExtras: AbsoluteSizeSpan size/dip', absSpan.size === 24 && absSpan.dip === true, true);
  assert('textExtras: RelativeSizeSpan.proportion === 1.5', relSpan.proportion, 1.5);
  assert('textExtras: StyleSpan.style === boldItalic', styleSpan.style, 'boldItalic');
  assert('textExtras: TypefaceSpan.typeface === boldSerif', tfSpan.typeface, boldSerif);
  assert('textExtras: ClickableSpan color/underline', clickSpan.color === Color.BLUE && clickSpan.isUnderlineText === false, true);
  clickSpan.addEventListener('click', () => {});

  const ssb = new SpannableStringBuilder('Hi ');
  ssb.append('Bold', [fgSpan, bgSpan, styleSpan, ulSpan], 'exclusiveInclusive');
  ssb.append(' Link', clickSpan);
  ssb.insert(3, 'My ');
  assert('textExtras: ssb.toString() after append/insert', ssb.toString(), 'Hi My Bold Link');
  assert('textExtras: ssb.length === 15', ssb.length, 15);
  assert('textExtras: getSpanFlags exclusiveInclusive', ssb.getSpanFlags(fgSpan), 'exclusiveInclusive');
  assert('textExtras: getSpanStart(fgSpan) === 6', ssb.getSpanStart(fgSpan), 6);
  assert('textExtras: getSpans count === 5', ssb.getSpans().length, 5);

  ssb.setSpan(absSpan, 0, 2, 'inclusiveInclusive');
  ssb.setSpan(relSpan, 0, 2);
  ssb.setSpan(stSpan, 0, 2);
  ssb.setSpan(tfSpan, 0, 2);
  assert('textExtras: setSpan out of bounds throws RangeError',
    thrown(() => ssb.setSpan(absSpan, 0, 999)) instanceof RangeError,
    true);

  // append() must validate all spans and flags before mutating buffer
  const ssbAtomic = new SpannableStringBuilder('Keep');
  const keepSpan = new UnderlineSpan();
  ssbAtomic.setSpan(keepSpan, 0, 4, 'exclusiveInclusive');
  assert('textExtras: append with non-TextSpan native object throws TypeError',
    thrown(() => ssbAtomic.append('X', [new UnderlineSpan(), /** @type {any} */ (new SpannableStringBuilder('invalid'))])) instanceof TypeError,
    true);
  assert('textExtras: append throwing preserves text', ssbAtomic.toString(), 'Keep');
  assert('textExtras: append throwing preserves existing spans', ssbAtomic.getSpans().length, 1);
  assert('textExtras: append throwing preserves span instance and range',
    ssbAtomic.getSpans()[0] === keepSpan && ssbAtomic.getSpanStart(keepSpan) === 0 && ssbAtomic.getSpanEnd(keepSpan) === 4 &&
      ssbAtomic.getSpanFlags(keepSpan) === 'exclusiveInclusive',
    true);
  assert('textExtras: append with invalid flags throws TypeError without mutating',
    thrown(() => ssbAtomic.append('Y', [new UnderlineSpan()], /** @type {any} */ ('badFlag'))) instanceof TypeError &&
      ssbAtomic.toString() === 'Keep' && ssbAtomic.getSpans().length === 1,
    true);
  assert('textExtras: removeSpan/getSpanStart/getSpanEnd/getSpanFlags reject non-TextSpan native object',
    thrown(() => ssbAtomic.removeSpan(/** @type {any} */ (ssbAtomic))) instanceof TypeError &&
      thrown(() => ssbAtomic.getSpanStart(/** @type {any} */ (ssbAtomic))) instanceof TypeError &&
      thrown(() => ssbAtomic.getSpanEnd(/** @type {any} */ (ssbAtomic))) instanceof TypeError &&
      thrown(() => ssbAtomic.getSpanFlags(/** @type {any} */ (ssbAtomic))) instanceof TypeError,
    true);

  tv.setSpannableText(ssb);
  assert('textExtras: tv.setSpannableText preserves text', tv.text, 'Hi My Bold Link');

  const root = new FrameLayout(activity);
  root.addView(tv, new FrameLayoutParams(FrameLayoutParams.MATCH_PARENT, FrameLayoutParams.WRAP_CONTENT));
  const laidOut = new Promise((resolve) => {
    tv.addEventListener('layout', () => resolve(true), { once: true });
    setTimeout(() => resolve(false), 3000);
  });
  activity.setContentView(root);
  await laidOut;
  assert('textExtras: laid out tv.lineCount >= 1 && baseline >= 0', tv.lineCount >= 1 && tv.baseline >= 0, true);

  ssb.removeSpan(tfSpan);
  assert('textExtras: removeSpan makes getSpanStart === -1', ssb.getSpanStart(tfSpan), -1);
  ssb.delete(0, 3);
  assert('textExtras: delete updates text', ssb.toString(), 'My Bold Link');
  ssb.replace(0, 2, 'Your');
  assert('textExtras: replace updates text', ssb.toString(), 'Your Bold Link');
  ssb.clearSpans();
  assert('textExtras: clearSpans empties getSpans', ssb.getSpans().length, 0);
  ssb.clear();
  assert('textExtras: clear empties length', ssb.length, 0);
}
