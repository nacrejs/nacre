---
type: reference
native: "android.widget.TextView#setLastBaselineToBottomHeight"
---

# `TextView`: `lastBaselineToBottomHeight` property

The **`lastBaselineToBottomHeight`** property is the distance from the baseline of the last line of text to the bottom edge of the view, in dp. The baseline is the horizontal line a line of text is set on: the bottoms of letters like `a` and `x` rest on it, and the lower parts of `g` and `y` extend below it.

Once this property is written, how far the last line sits from the bottom edge of the view is fixed and doesn't change with the text size or typeface. Use it when a design spec marks spacing by baseline.

## Value

A number (0 or greater, which can be fractional), or `null`.

- Readable: yes.
- Writable: yes. It can be written while the view is free.
- Default: `null`, not set. How much space is left below the last line is decided by [`paddingBottom`](../view/paddingbottom.md) and the typeface.
- Once a number is written, it overrides `paddingBottom`: whichever you write first, as long as this isn't `null`, the baseline of the last line is that far from the bottom edge, and `paddingBottom` doesn't affect the position. `paddingBottom` still reads back the number you wrote; after this property is set back to `null`, `paddingBottom` takes effect again.
- After [`textSize`](textsize.md) or [`typeface`](typeface.md) changes, the distance is still the number you wrote and doesn't need to be rewritten.
- It follows [`fontScaling`](fontscaling.md): when that is `true` (the default), the distance scales with the system's font size together with the text size; when it is `false`, it is fixed dp.
- What you read back is the number you wrote. Converted to screen pixels it is rounded, so the distance after layout can differ from the number you wrote by less than 1 pixel.
- When the distance you write is smaller than the height the typeface needs below the baseline anyway, the bottom padding is 0 and the baseline lands where the typeface itself puts it, farther from the bottom edge than the number you wrote.

### Invalid values

- Not a finite number (`'x'`, `NaN`): throws `TypeError`, for example `lastBaselineToBottomHeight: expected a finite number, got "x"`.
- A negative number: throws `RangeError`, for example `lastBaselineToBottomHeight: -1 is negative; expected 0 or more`.
- After a throw the value doesn't change. `undefined` is the same as `null`.

## Examples

```js
application.addEventListener('activitycreate', (e) => {
  const root = new LinearLayout();
  root.orientation = 'vertical';
  const caption = new TextView();
  caption.text = 'Caption';
  caption.lastBaselineToBottomHeight = 40;
  caption.addEventListener('layoutchange', () => {
    const frame = caption.frame;
    const baseline = caption.baseline;
    if (frame === null || baseline === null) return;
    console.log(frame.height - baseline);
  });
  root.addView(caption);
  e.activity.contentView = root;
});
```

**Result**: After layout, the console prints a number approximately equal to `40`: the height of the view minus the distance from the baseline to the top edge is the distance from this line's baseline to the bottom edge.

```js
const footer = new TextView();
footer.text = 'All rights reserved';
footer.paddingBottom = 4;
footer.lastBaselineToBottomHeight = 20;
footer.lastBaselineToBottomHeight = null;
console.log(footer.paddingBottom);
```

**Result**: The console prints `4`. After `lastBaselineToBottomHeight` is set back to `null`, the bottom is left blank as `paddingBottom` says, 4 dp.

## Corresponding Android API

`TextView.setLastBaselineToBottomHeight(int)` and `getLastBaselineToBottomHeight()`. Java takes pixels; JS uses dp. Java implements it by changing the bottom padding, so a later `setPadding()` overrides it and it has to be set again after the text size changes; in Nacre, as long as it isn't `null` it is what counts, regardless of order, and it is kept after the text size changes.

## See also

- [`firstBaselineToTopHeight`](firstbaselinetotopheight.md): the distance from the first line's baseline to the top edge
- [`baseline`](baseline.md): the actual position of the first line's baseline after layout
- [`lineHeight`](lineheight.md): the distance between lines
