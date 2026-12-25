---
type: reference
native: "android.widget.TextView#setFirstBaselineToTopHeight"
---

# `TextView`: `firstBaselineToTopHeight` property

The **`firstBaselineToTopHeight`** property is the distance from the baseline of the first line of text to the top edge of the view, in dp. The baseline is the horizontal line a line of text is set on: the bottoms of letters like `a` and `x` rest on it, and the lower parts of `g` and `y` extend below it.

Once this property is written, how far the first line sits from the top edge of the view is fixed and doesn't change with the text size or typeface. Use it when a design spec marks spacing by baseline.

## Value

A number (0 or greater, which can be fractional), or `null`.

- Readable: yes.
- Writable: yes. It can be written while the view is free.
- Default: `null`, not set. The position of the first line is decided by [`paddingTop`](../view/paddingtop.md) and the typeface.
- Once a number is written, it overrides `paddingTop`: whichever you write first, as long as this isn't `null`, the baseline of the first line is that far from the top edge, and `paddingTop` doesn't affect the position. `paddingTop` still reads back the number you wrote; after this property is set back to `null`, `paddingTop` takes effect again.
- After [`textSize`](textsize.md) or [`typeface`](typeface.md) changes, the distance is still the number you wrote and doesn't need to be rewritten.
- It follows [`fontScaling`](fontscaling.md): when that is `true` (the default), the distance scales with the system's font size together with the text size; when it is `false`, it is fixed dp.
- What you read back is the number you wrote. For the actual position of the first line's baseline after layout, read [`baseline`](baseline.md); converted to screen pixels it is rounded, so it can differ from the number you wrote by less than 1 pixel.
- When the distance you write is smaller than the height the typeface needs above the baseline anyway, the top padding is 0 and the baseline lands where the typeface itself puts it, lower than the number you wrote.

### Invalid values

- Not a finite number (`'x'`, `NaN`): throws `TypeError`, for example `firstBaselineToTopHeight: expected a finite number, got "x"`.
- A negative number: throws `RangeError`, for example `firstBaselineToTopHeight: -1 is negative; expected 0 or more`.
- After a throw the value doesn't change. `undefined` is the same as `null`.

## Examples

```js
application.addEventListener('activitycreate', (e) => {
  const root = new LinearLayout();
  root.orientation = 'vertical';
  const heading = new TextView();
  heading.text = 'Title';
  heading.textSize = 20;
  heading.firstBaselineToTopHeight = 60;
  heading.addEventListener('layoutchange', () => {
    console.log(heading.baseline);
  });
  root.addView(heading);
  e.activity.contentView = root;
});
```

**Result**: After layout, the console prints a number approximately equal to `60`.

```js
const title = new TextView();
title.text = 'Title';
title.firstBaselineToTopHeight = 32;
title.paddingTop = 8;
console.log(title.firstBaselineToTopHeight, title.paddingTop);
```

**Result**: The console prints `32 8`. After being put in an activity, the baseline of the first line is 32 dp from the top edge, and writing `paddingTop` afterward doesn't affect the position.

## Corresponding Android API

`TextView.setFirstBaselineToTopHeight(int)` and `getFirstBaselineToTopHeight()`. Java takes pixels; JS uses dp. Java implements it by changing the top padding, so a later `setPadding()` overrides it and it has to be set again after the text size changes; in Nacre, as long as it isn't `null` it is what counts, regardless of order, and it is kept after the text size changes.

## See also

- [`lastBaselineToBottomHeight`](lastbaselinetobottomheight.md): the distance from the last line's baseline to the bottom edge
- [`baseline`](baseline.md): the actual position of the first line's baseline after layout
- [`lineHeight`](lineheight.md): the distance between lines
