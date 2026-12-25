# Displaying text

This guide covers how to use [`TextView`](../api/text-view.md) to display text on the screen: set the text size, color, and weight, change the font, limit the number of lines and add an ellipsis, align, adjust line height and letter spacing, follow changes to the system's font size, and let the user copy.

## Recommended approach

- **Use `textSize` for the text size, and keep `fontScaling` as `true`.** When the user makes the font larger in the system settings, the text grows with it, so users who can't see small text can still use the app. Write `fontScaling` as `false` only where enlarging would break things, such as a number pad or icon fonts.
- **Use the `weight` of `Typeface.create()` for weight.** 400 is regular and 700 is bold.
- **For long text, always decide what happens when it doesn't fit.** For things that can only take one line, such as titles in a list, write `maxLines = 1` and `ellipsize = 'end'`.
- **Set the properties on a free view first, then put it in an activity.** All properties can be written while the view is free, and they take effect at once when it's put in an activity.

## First example

Starting from a blank app, show a heading, a paragraph of body text, and a line of note at the top of the activity.

```js
application.addEventListener('activitycreate', (e) => {
  const activity = e.activity;
  const page = new LinearLayout();
  page.orientation = 'vertical';
  page.paddingStart = 24;
  page.paddingEnd = 24;

  const title = new TextView();
  title.text = 'Account overview';
  title.textSize = 28;
  title.typeface = Typeface.create(null, { weight: 700 });

  const body = new TextView();
  body.text = 'This shows your total assets, today\'s earnings, and your holdings. Data is updated every 15 minutes, and not on holidays.';
  body.textSize = 16;
  body.lineHeight = 24;
  body.layout.margin = { top: 8 };

  const note = new TextView();
  note.text = 'Data source: public exchange information';
  note.textSize = 12;
  note.textColor = '#888888';
  note.layout.margin = { top: 16 };

  page.addView(title);
  page.addView(body);
  page.addView(note);
  activity.contentView = page;

  activity.addEventListener('windowinsetschange', () => {
    const insets = activity.windowInsets;
    if (insets === null) return;
    page.paddingTop = insets.systemBars.top + 16;
  });
});
```

**Effect**

- Below the status bar is the bold "Account overview", and 8 dp below it is the 16 dp body text, which wraps automatically to the screen width with 24 dp between lines.
- At the bottom is a line of 12 dp gray small text.

To try one of the sections below on its own, first write these lines, then follow them with that section's code:

```js
const title = new TextView();
const body = new TextView();
```

## Setting the text size and color

```js
title.textSize = 22;
title.textColor = '#1a1a1a';
body.textColor = 'rgba(0, 0, 0, 0.6)';
```

**Effect**: The title becomes 22 dp and close to black; the body text becomes black at 60% opacity. For how to write colors, see [Colors](../api/colors.md).

The unit of `textSize` is dp. With the system font size at its default, the text is drawn at this size.

## Bold, italic, and changing the font

```js
title.typeface = Typeface.create(null, { weight: 700 });
body.typeface = Typeface.create('serif', { italic: true });
```

**Effect**: The title is bold in the system's default font; the body text changes to an italic serif font.

The first parameter of `Typeface.create()` is the font family: `null` is the system's default font, and you can also write a name such as `'serif'`, `'sans-serif'`, or `'monospace'`, or an existing `Typeface`. `weight` is from 1 to 1000, and a value outside this range throws `RangeError`. See [`Typeface`](../api/typeface.md).

### Using a font file from the project

Put the font file in the project's `assets/` directory and read it with `Typeface.createFromAsset()`:

```js
// The file is at assets/fonts/brand.ttf in the project
const brand = Typeface.createFromAsset('fonts/brand.ttf');
title.typeface = brand;
```

**Effect**: The title changes to this font.

The path is relative to the project's `assets/` directory. When the file doesn't exist, an `Error` is thrown, and its `name` is the exception name the system gave. The font is bundled into the app at build time, and reading is synchronous.

## Showing only one line, with an ellipsis when it doesn't fit

```js
title.text = 'A very, very long fund name that surely can\'t fit on one line (Class A shares)';
title.maxLines = 1;
title.ellipsize = 'end';
```

**Effect**: The title takes only one line, and the part that doesn't fit is replaced with `…` at the end.

When `maxLines` is `null` (the default), the number of lines is unlimited. If you limit the number of lines without writing `ellipsize`, the part that doesn't fit is simply cut off, with no ellipsis. The ellipsis can also go at the beginning (`'start'`) or in the middle (`'middle'`); see [`ellipsize`](../api/text-view/ellipsize.md).

### Finding out how many lines the text took

```js
body.maxLines = 3;
body.addEventListener('layoutchange', () => {
  console.log(body.lineCount);
});
```

**Effect**: After each layout of `body`, the console prints the number of lines it laid out, at most 3. `lineCount` is `null` until the view is in an activity and has been laid out once.


## Centering or right-aligning text

```js
title.layout = { width: 'matchParent' };
title.gravity = ['centerHorizontal'];
```

**Effect**: The title stretches to the parent view's width, and the text is horizontally centered inside it.

Which side the text sits on only matters when the view is wider than the text. A `TextView` is as wide as its text by default, so first use `layout` to make it fill the parent view. `gravity` takes one name per direction, and to center in both directions you write `['centerHorizontal', 'centerVertical']`; `'center'` isn't accepted. See [`gravity`](../api/text-view/gravity.md).

## Adjusting line height and letter spacing

```js
body.lineHeight = 26;
body.letterSpacing = 0.05;
```

**Effect**: Each line of body text takes 26 dp of height; there's an extra 5% of the text size between characters.

- When `lineHeight` is `null` (the default), the font's own line height is used.
- The unit of `letterSpacing` is a multiple of the text size (em), and it can be negative to pull characters closer together.

To align the first line of text on a baseline with other views, use [`firstBaselineToTopHeight`](../api/text-view/firstbaselinetotopheight.md): it fixes the distance from the first line's baseline to the view's top edge, and doesn't change with the text size.

## Following the system's font size

When the user makes the font larger in the system settings, text with `fontScaling` set to `true` (the default) grows with it. You don't need to write any code.

Some text would break the interface if enlarged, such as the digits on a numeric keypad. Turn off following for that text:

```js
const digit = new TextView();
digit.text = '7';
digit.textSize = 32;
digit.fontScaling = false;
```

**Effect**: No matter how large the system font is, `digit` is drawn at 32 dp.

For the text size actually used to draw, read [`resolvedTextSize`](../api/text-view/resolvedtextsize.md). From Android 14, the scaling isn't proportional: on a Pixel 6 (Android 17), when the system font is set to 2x, text of 14 dp is drawn at 26 dp, while text of 100 dp is basically unchanged.

## Shrinking the text size automatically when it doesn't fit

```js
const amount = new TextView();
amount.text = '¥ 12,345,678.90';
amount.maxLines = 1;
amount.layout = { width: 'matchParent' };
amount.autoSize = { min: 12, max: 40, step: 1 };
```

**Effect**: When it fits in one line, `amount` uses 40 dp; when it doesn't, it shrinks step by step, down to a minimum of 12 dp.

You can also pick from just a few sizes: `autoSize = { sizes: [16, 24, 32] }`. After `autoSize` is set back to `null`, the text size goes back to `textSize`. See [`autoSize`](../api/text-view/autosize.md).

## Making digits the same width

For numbers that change, such as amounts and times, tabular digits keep the position from shifting left and right:

```js
const clock = new TextView();
clock.text = '09:41:07';
clock.fontFeatureSettings = "'tnum'";
```

**Effect**: Every digit takes the same width. The font itself must support this feature.

`fontFeatureSettings` is written the same way as CSS's `font-feature-settings`.

## Adding underline, strikethrough, and shadow

```js
const oldPrice = new TextView();
oldPrice.text = '¥ 199';
oldPrice.isStrikeThruText = true;

const link = new TextView();
link.text = 'View the agreement';
link.isUnderlineText = true;

const caption = new TextView();
caption.text = 'Text on an image';
caption.textColor = '#ffffff';
caption.textShadow = { radius: 4, dx: 0, dy: 1, color: '#00000080' };
```

**Effect**: The original price has a line through the middle; "View the agreement" is underlined; the white text has a ring of translucent black shadow, so it's readable even over a light image.

All four members of `textShadow` must be written, in dp; write `null` to remove the shadow.

## Letting the user long-press to copy

```js
const orderNo = new TextView();
orderNo.text = 'Order no. 2026120500123';
orderNo.isTextSelectable = true;
```

**Effect**: When the user long-presses `orderNo`, the text is selected and the system's copy menu pops up.

## See also

- [`TextView`](../api/text-view.md): all properties
- [`Typeface`](../api/typeface.md): fonts
- [Units](../api/units.md): why the text size is in dp
- [Colors](../api/colors.md): how to write colors
- [Building a text input](text-input.md): let the user type text
