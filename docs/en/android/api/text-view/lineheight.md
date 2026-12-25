---
type: reference
native: "android.widget.TextView#setLineHeight"
---

# `TextView`: `lineHeight` property

The **`lineHeight`** property is the line height: the distance between adjacent lines of text, in dp. Each extra line of text makes the view taller by one line height.

## Value

A number (0 or greater, which can be fractional), or `null`.

- Readable: yes.
- Writable: yes. It can be written while the view is free.
- Default: `null`, which uses the typeface's own line height. The typeface's own line height varies with the text size: on a Pixel 6 (Android 17), 30 dp text is about 35 dp.
- Once a number is written, the line height is fixed at that number regardless of the text size and typeface: after [`textSize`](textsize.md) or [`typeface`](typeface.md) changes, the line height is still the number you wrote and doesn't need to be rewritten.
- It follows [`fontScaling`](fontscaling.md): when that is `true` (the default), the line height scales with the system's font size together with the text size; when it is `false`, the line height is fixed dp.
- What you read back is the number you wrote, and it doesn't change with the system's font size.
- Writing `null` goes back to the typeface's own line height.

### Invalid values

- Not a finite number (`'x'`, `NaN`): throws `TypeError`, for example `lineHeight: expected a finite number, got "x"`.
- A negative number: throws `RangeError`, for example `lineHeight: -1 is negative; expected 0 or more`.
- After a throw the value doesn't change. `undefined` is the same as `null`.

## Examples

```js
const body = new TextView();
body.text = 'Line one\nLine two\nLine three';
body.textSize = 16;
body.lineHeight = 24;
body.textSize = 18;
console.log(body.lineHeight);
```

**Result**: The console prints `24`. After being put in an activity, the distance between the lines of the three-line text is 24 dp, and it doesn't change when the text size changes; three lines are 48 dp taller than one.

```js
const note = new TextView();
note.text = 'Note';
note.lineHeight = 30;
note.lineHeight = null;
console.log(note.lineHeight);
```

**Result**: The console prints `null`. `note` goes back to the typeface's own line height.

## Corresponding Android API

`TextView.setLineHeight(int unit, float lineHeight)` and `getLineHeight()`. When `fontScaling` is `true` it is like setting with `COMPLEX_UNIT_SP`, and when `false`, with `COMPLEX_UNIT_DIP`. In Java, `setLineHeight` converts to a line spacing using the text size at that moment, so the line height changes after the text size changes; in Nacre the line height keeps the value you wrote.

## See also

- [`textSize`](textsize.md): the text size
- [`firstBaselineToTopHeight`](firstbaselinetotopheight.md), [`lastBaselineToBottomHeight`](lastbaselinetobottomheight.md): the distance from the first and last lines to the top and bottom edges
- [`fontScaling`](fontscaling.md): whether it follows the system's font size
