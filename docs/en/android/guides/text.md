# Displaying text

This guide explains how to display text with [`TextView`](../api/text-view.md): sizing, colors, weights and custom fonts, line clamping and ellipsizing, alignment, line height and letter spacing, auto-sizing, and rich text via [`SpannableStringBuilder`](../api/spannable-string-builder.md).

Length properties on `TextView` (`textSize`, `lineHeight`, `setLineSpacing`, `setShadowLayer`, `autoSize`) use native pixels (px) by default; multiply by `activity.density` for dp-equivalent sizing or call `setTextSize(unit, size)`.

## Recommended practices

- **Scale pixel sizes by `activity.density` or use `setTextSize(unit, size)`** for consistent physical sizing across screen densities.
- **Use [`Typeface.create()`](../api/typeface.md)** for font weights and italics (such as `{ weight: 700, italic: true }`).
- **Clamp and ellipsize single-line titles** with `maxLines = 1` and `ellipsize = 'end'`.
- **Use [`SpannableStringBuilder`](../api/spannable-string-builder.md)** and span classes with `tv.setSpannableText(ssb)` (or `tv.text = ssb`) for inline styles and clickable links.

## First example

Display a title, body paragraph, and caption at the top of a page.

```js
application.addEventListener('activitycreate', (e) => {
  const activity = e.activity;
  const px = (dp) => Math.round(dp * activity.density);

  const page = new LinearLayout(activity);
  page.orientation = 'vertical';
  page.setPadding(px(24), px(24), px(24), px(24));

  const title = new TextView(activity);
  title.text = 'Account overview';
  title.textSize = px(28);
  title.typeface = Typeface.create(null, { weight: 700 });

  const body = new TextView(activity);
  body.text = 'View your total balance, daily returns, and holdings. Quotes refresh every 15 minutes.';
  body.textSize = px(16);
  body.lineHeight = px(24);
  const bodyLp = new LinearLayoutParams(LayoutParams.MATCH_PARENT, LayoutParams.WRAP_CONTENT);
  bodyLp.topMargin = px(8);
  body.layoutParams = bodyLp;

  const note = new TextView(activity);
  note.text = 'Source: public exchange data';
  note.textSize = px(12);
  note.textColor = Color.parseColor('#888888');
  const noteLp = new LinearLayoutParams(LayoutParams.MATCH_PARENT, LayoutParams.WRAP_CONTENT);
  noteLp.topMargin = px(16);
  note.layoutParams = noteLp;

  page.addView(title);
  page.addView(body);
  page.addView(note);
  activity.setContentView(page);
});
```

## Text size and color

`textSize` takes native pixels (px); `setTextSize(unit, size)` accepts an Android `TypedValue` unit (`0` = px, `1` = dp, `2` = sp). Colors are 32-bit ARGB integers (see [`Color`](../api/color.md)):

```js
title.textSize = 48;
title.textColor = Color.parseColor('#1a1a1a');
body.textColor = Color.argb(0x99, 0, 0, 0);
```

## Bold, italic, and custom fonts

```js
title.typeface = Typeface.create(null, { weight: 700 });
body.typeface = Typeface.create(Typeface.SERIF, { italic: true });

// Load assets/fonts/tall.ttf
const custom = Typeface.createFromAsset('fonts/tall.ttf');
title.typeface = custom;
```

## Line limits and ellipsizing

```js
title.text = 'A very long fund title that will not fit on a single line';
title.maxLines = 1;
title.ellipsize = 'end';
```

After layout, read `lineCount` and `baseline` (px) inside a [`layout`](../api/view.md) listener:

```js
body.addEventListener('layout', () => {
  console.log(body.lineCount, body.baseline);
});
```

## Alignment, line height, spacing, and auto-sizing

- Alignment: use `textAlignment` (`'center'`, `'textStart'`, `'textEnd'`, etc.) or `gravity` (`Gravity.CENTER_HORIZONTAL | Gravity.CENTER_VERTICAL`).
- Spacing: `lineHeight` (px), `setLineSpacing(add, mult)` (`add` in px), and `letterSpacing` (in em).
- Auto-sizing:

```js
const amount = new TextView(activity);
amount.text = '$12,345,678.90';
amount.maxLines = 1;
amount.layoutParams = new LinearLayoutParams(LayoutParams.MATCH_PARENT, LayoutParams.WRAP_CONTENT);
amount.autoSize = { min: 16, max: 40, step: 4 }; // in px
```

You can also pass preset pixel sizes via `amount.autoSize = { sizes: [18, 24, 32] }`, or `null` to disable auto-sizing.

## Text shadows and font features

```js
title.setShadowLayer(4, 2, 3, Color.BLACK); // radius, dx, dy in px
title.clearShadowLayer();

const clock = new TextView(activity);
clock.text = '09:41:07';
clock.fontFeatureSettings = "'tnum'";
```

## Rich text and clickable links

Build styled ranges with [`SpannableStringBuilder`](../api/spannable-string-builder.md) and pass them to `tv.setSpannableText(ssb)` (or `tv.text = ssb`):

```js
const link = new ClickableSpan({ color: Color.BLUE, isUnderlineText: false });
link.addEventListener('click', () => {
  console.log('open terms');
});

const ssb = new SpannableStringBuilder('I agree to the ');
ssb.append('Terms of Service', [new StyleSpan('bold'), link], 'exclusiveInclusive');

const tv = new TextView(activity);
tv.setSpannableText(ssb);
```

See [`ForegroundColorSpan`](../api/foreground-color-span.md), [`BackgroundColorSpan`](../api/background-color-span.md), [`AbsoluteSizeSpan`](../api/absolute-size-span.md), [`RelativeSizeSpan`](../api/relative-size-span.md), [`UnderlineSpan`](../api/underline-span.md), [`StrikethroughSpan`](../api/strikethrough-span.md), and [`TypefaceSpan`](../api/typeface-span.md).

## See also

- [`TextView`](../api/text-view.md)
- [`Typeface`](../api/typeface.md)
- [`SpannableStringBuilder`](../api/spannable-string-builder.md)
- [`Color`](../api/color.md)
- [Creating a text input](text-input.md)
