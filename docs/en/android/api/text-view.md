---
type: reference
native: android.widget.TextView
status: partial
---

# `TextView`

**`TextView`** represents a piece of text displayed on the screen. The text's content, size, color, font, alignment, and line count are all determined by its properties.

`TextView` only displays; the user can't edit the text in it. To let the user type, use its subclass [`EditText`](edit-text.md). `TextView` is also a [view](view.md): padding, background, and click events come from `View`.

All of `TextView`'s properties are [state](native-classes.md#the-four-kinds-of-members): they can be written while the view is free, and what you write reads back unchanged (`textLocales` and `minimumFontMetrics` read back as a frozen copy). Only `resolvedTextSize`, `lineCount`, and `baseline` are layout values, which exist only after the view is in an activity and has been laid out. It is created without the system theme's styles, and each property's default is fixed and written on its own member page.

**Inheritance**: `EventTarget` → [`View`](view.md) → `TextView`

For how to use it for common text such as headings, body text, and multi-line truncation, see the guide [Displaying text](../guides/text.md).

## Constructor

[`TextView()`](text-view/constructor.md)

Creates a free `TextView` with empty text.

## Instance properties

Also inherits properties from [`View`](view.md). Inherited properties commonly used with `TextView` are the four paddings such as `paddingTop`, [`textAlignment`](view/textalignment.md), `layout`, and `background`.

Properties marked "from Android 13" or "from Android 15" don't exist on older systems: `'lineBreakStyle' in label` is `false` there. Check before using them.

Content:

| Property | Description |
| --- | --- |
| [`text`](text-view/text.md) | The text displayed (a string or [`SpannableStringBuilder`](spannable-string-builder.md)) |

Font and size:

| Property | Description |
| --- | --- |
| [`textSize`](text-view/textsize.md) | The text size, in dp |
| [`fontScaling`](text-view/fontscaling.md) | Whether the text size scales with the system's font size setting |
| [`typeface`](text-view/typeface.md) | The font |
| [`fontVariationSettings`](text-view/fontvariationsettings.md) | The axes of a variable font, such as weight |
| [`fontFeatureSettings`](text-view/fontfeaturesettings.md) | Font features, such as tabular numbers |
| [`autoSize`](text-view/autosize.md) | Shrinks the text size automatically when the text doesn't fit |
| [`textScaleX`](text-view/textscalex.md) | The factor that stretches characters wider or narrower |
| [`resolvedTextSize`](text-view/resolvedtextsize.md) <small>read-only</small> | The text size actually used to draw the text |

Color and decoration:

| Property | Description |
| --- | --- |
| [`textColor`](text-view/textcolor.md) | The text color |
| [`highlightColor`](text-view/highlightcolor.md) | The color under selected text |
| [`textShadow`](text-view/textshadow.md) | The text's shadow |
| [`isUnderlineText`](text-view/isunderlinetext.md) | Adds an underline |
| [`isStrikeThruText`](text-view/isstrikethrutext.md) | Adds a strikethrough |

Lines and spacing:

| Property | Description |
| --- | --- |
| [`letterSpacing`](text-view/letterspacing.md) | Letter spacing, a multiple of the text size |
| [`lineHeight`](text-view/lineheight.md) | Line height |
| [`firstBaselineToTopHeight`](text-view/firstbaselinetotopheight.md) | The distance from the first line's baseline to the view's top edge |
| [`lastBaselineToBottomHeight`](text-view/lastbaselinetobottomheight.md) | The distance from the last line's baseline to the view's bottom edge |
| [`includeFontPadding`](text-view/includefontpadding.md) | Whether to leave the font's extra space above and below the lines |
| [`maxLines`](text-view/maxlines.md) | The maximum number of lines to display |
| [`minLines`](text-view/minlines.md) | The minimum number of lines of height to occupy |
| [`ellipsize`](text-view/ellipsize.md) | Where the ellipsis goes when the text doesn't fit |
| [`marqueeRepeatLimit`](text-view/marqueerepeatlimit.md) | How many times the marquee scrolls |
| [`lineCount`](text-view/linecount.md) <small>read-only</small> | How many lines were laid out |
| [`baseline`](text-view/baseline.md) <small>read-only</small> | The distance from the first line's baseline to the view's top edge |

Line breaking and justification:

| Property | Description |
| --- | --- |
| [`breakStrategy`](text-view/breakstrategy.md) | How the places to break lines are chosen |
| [`hyphenationFrequency`](text-view/hyphenationfrequency.md) | How much automatic hyphenation is done |
| [`justificationMode`](text-view/justificationmode.md) | Whether the text is justified |
| [`lineBreakStyle`](text-view/linebreakstyle.md) | How strict the line breaking rules for Chinese and Japanese are. From Android 13 |
| [`lineBreakWordStyle`](text-view/linebreakwordstyle.md) | Whether Japanese and Korean break lines between phrases. From Android 13 |

Language:

| Property | Description |
| --- | --- |
| [`textLocales`](text-view/textlocales.md) | The text's language, which decides the glyphs and the hyphenation and line breaking rules |

Line height and glyph extent:

| Property | Description |
| --- | --- |
| [`isElegantTextHeight`](text-view/iseleganttextheight.md) | Whether enough room is left for text that reaches far up and down |
| [`isFallbackLineSpacing`](text-view/isfallbacklinespacing.md) | Whether lines that use a fallback font grow taller |
| [`isLocalePreferredLineHeightForMinimumUsed`](text-view/islocalepreferredlineheightforminimumused.md) | Whether every line is at least as tall as the text's language usually needs. From Android 15 |
| [`minimumFontMetrics`](text-view/minimumfontmetrics.md) | The minimum height every line must have. From Android 15 |
| [`useBoundsForWidth`](text-view/useboundsforwidth.md) | Whether the width is measured from the area the glyphs draw in. From Android 15 |
| [`shiftDrawingOffsetForStartOverhang`](text-view/shiftdrawingoffsetforstartoverhang.md) | Whether the text moves inward when the first character reaches out toward the start. From Android 15 |

Position and selection:

| Property | Description |
| --- | --- |
| [`gravity`](text-view/gravity.md) | Which side of the view the text sits on |
| [`isTextSelectable`](text-view/istextselectable.md) | Whether the user can long-press to select and copy |
| [`selectAllOnFocus`](text-view/selectallonfocus.md) | Whether all the text is selected when the view takes focus |

Cursor and selection handles:

| Property | Description |
| --- | --- |
| [`textCursorDrawable`](text-view/textcursordrawable.md) | The cursor in a text field |
| [`textSelectHandle`](text-view/textselecthandle.md) | The selection handle under the cursor |
| [`textSelectHandleLeft`](text-view/textselecthandleleft.md) | The selection handle at the start of a selection |
| [`textSelectHandleRight`](text-view/textselecthandleright.md) | The selection handle at the end of a selection |

## Instance methods

`TextView` has no methods of its own. It inherits methods from [`View`](view.md), such as `measure()` and `animate()`.

## Events

`TextView` has no events of its own. The ones commonly used are these inherited from [`View`](view.md):

| Event | When it is dispatched |
| --- | --- |
| [`click`](view/click-event.md) | The user taps this text |
| [`layoutchange`](view/layoutchange-event.md) | The position or size changed, such as after the text gets longer |

## Text size and the system's font size

The user can adjust the font size in the system settings. When `fontScaling` is `true` (the default), `textSize`, `lineHeight`, `firstBaselineToTopHeight`, `lastBaselineToBottomHeight`, and `autoSize` scale with this setting; when it is `false`, they are fixed dp.

From Android 14, the scaling isn't proportional: on a Pixel 6 (Android 17), when the system sets the font to 2x, text of 14 dp is drawn at 26 dp, while text of 100 dp is still 100 dp, so large text barely scales. For the text size actually used to draw, read [`resolvedTextSize`](text-view/resolvedtextsize.md).

After the user changes the setting, the runtime hands these properties of every `TextView` on the activities to the system again, and your code doesn't need to handle it.

## Examples

### A heading and body text on an activity

Starting from a blank app, show a large heading and a paragraph of gray body text at the top of the activity.

```js
application.addEventListener('activitycreate', (e) => {
  const activity = e.activity;
  const root = new LinearLayout();
  root.orientation = 'vertical';
  root.paddingStart = 24;
  root.paddingEnd = 24;

  const title = new TextView();
  title.text = 'Market today';
  title.textSize = 28;
  title.typeface = Typeface.create(null, { weight: 700 });

  const body = new TextView();
  body.text = 'Closing prices are updated from the data the exchange publishes, refreshed every 15 minutes.';
  body.textSize = 16;
  body.textColor = '#666666';
  body.lineHeight = 24;

  root.addView(title);
  root.addView(body);
  activity.contentView = root;

  activity.addEventListener('windowinsetschange', () => {
    const insets = activity.windowInsets;
    if (insets === null) return;
    root.paddingTop = insets.systemBars.top + 16;
  });
});
```

**Effect**

- Below the status bar is the bold "Market today", and below it a paragraph of 16 dp gray body text.
- When the body text is longer than one line, it wraps automatically, with 24 dp between lines.

This code hasn't been run on a device as a whole. Each API it uses has been run in acceptance cases.

### Show only one line, with an ellipsis when it doesn't fit

```js
const name = new TextView();
name.text = 'A very, very long product name that surely can\'t fit on one line, followed by a specification';
name.maxLines = 1;
name.ellipsize = 'end';
```

**Effect**: After being put in an activity, only one line is shown, and the part that doesn't fit is replaced with `…` at the end. **Not verified on a device.**

For more ways to write it, see the guide [Displaying text](../guides/text.md).

## Corresponding Android API

| Java | JS |
| --- | --- |
| `new TextView(context)` | `new TextView()` |
| `tv.setText("Hi")` | `tv.text = 'Hi'` |
| `tv.setTextSize(TypedValue.COMPLEX_UNIT_SP, 16)` | `tv.textSize = 16` |
| `tv.setTextColor(Color.parseColor("#666666"))` | `tv.textColor = '#666666'` |
| `tv.setTypeface(Typeface.DEFAULT, Typeface.BOLD)` | `tv.typeface = Typeface.create(null, { weight: 700 })` |
| `tv.setGravity(Gravity.CENTER)` | `tv.gravity = ['centerHorizontal', 'centerVertical']` |
| `tv.setMaxLines(1)` | `tv.maxLines = 1` |
| `tv.setEllipsize(TextUtils.TruncateAt.END)` | `tv.ellipsize = 'end'` |
| `tv.setShadowLayer(4, 0, 2, Color.BLACK)` | `tv.textShadow = { radius: 4, dx: 0, dy: 2, color: '#000000' }` |
| `tv.setAutoSizeTextTypeUniformWithConfiguration(12, 40, 1, COMPLEX_UNIT_DIP)` | `tv.autoSize = { min: 12, max: 40, step: 1 }` |
| `tv.setBreakStrategy(Layout.BREAK_STRATEGY_BALANCED)` | `tv.breakStrategy = 'balanced'` |
| `tv.setTextLocales(LocaleList.forLanguageTags("ja-JP"))` | `tv.textLocales = ['ja-JP']` |
| `tv.setMarqueeRepeatLimit(-1)` | `tv.marqueeRepeatLimit = Infinity` |
| `tv.getLineCount()` | `tv.lineCount` |

## See also

- [Displaying text](../guides/text.md): headings, body text, line count, ellipsis, fonts, alignment
- [`Typeface`](typeface.md): the type of the `typeface` property
- [`EditText`](edit-text.md): text that can be typed into
- [Units](units.md): why the text size is in dp and how it follows the system font size
- [Colors](colors.md): how to write colors
