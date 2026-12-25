---
type: reference
native: "android.widget.TextView#setAutoSizeTextTypeUniformWithConfiguration"
---

# `TextView`: `autoSize` property

The **`autoSize`** property makes the text size shrink automatically when the text doesn't fit: from a given set of text sizes, the largest one that fits is used to draw.

## Value

One of the following three:

| What you write | Effect |
| --- | --- |
| `null` | No automatic scaling; the text size is [`textSize`](textsize.md) |
| `{ min, max, step }` | Pick from the text sizes from `min` to `max` in steps of `step`, all in dp |
| `{ sizes }` | Pick from the few text sizes listed in the array `sizes`, in dp |

- Readable: yes. What you read back is a frozen copy with only the members you wrote, and the `sizes` array is frozen too. Changing the original object after writing doesn't change the property.
- Writable: yes. It can be written while the view is free.
- Default: `null`.
- `min` is greater than 0, `max` is greater than `min`, and `step` is greater than 0. All three have to be written.
- `sizes` has at least one text size, and each is greater than 0.
- When it isn't `null`, `textSize` has no effect and the text size is decided by `autoSize`. `textSize` still reads back the number you wrote, and it can also be written in the meantime, with the value remembered.
- Setting it back to `null` returns the text size to `textSize`, including a value written while it was on.
- For the text size actually used to draw, read [`resolvedTextSize`](resolvedtextsize.md). The text size is rounded when converted to screen pixels, so the number you read can differ from the size you gave by a fraction of a dp.
- It follows [`fontScaling`](fontscaling.md): when that is `true` (the default), these text sizes scale with the system's font size; when it is `false`, they are fixed dp.

### When the text counts as not fitting

It is judged by the size of the view. The common way to write it is [`maxLines`](maxlines.md) set to `1` with the width following the parent view: the text shrinks when one line can't hold it, and uses the largest size when it fits. On a Pixel 6 (Android 17), a long English sentence that doesn't fit on one line shrank from 40 dp to 11.8 dp.

### Invalid values

An exception is thrown and the value doesn't change.

**`TypeError`**

- Not an object and not `null`: `autoSize: expected null, { min, max, step } or { sizes }, got "uniform"`.
- A member missing: `autoSize: required member step is missing; expected { min, max, step } or { sizes }`. Writing an empty object `{}` reports `min`.
- Both `sizes` and `min`, `max`, `step` written: `autoSize: give either sizes or min, max and step, not both`.
- A member that is not a finite number: `autoSize.min: expected a finite number, got "abc"`.
- `sizes` is not an array: `autoSize.sizes: expected an array of numbers, got 12`.

**`RangeError`**

- `min` is not greater than 0: `autoSize.min: 0 is not greater than 0`.
- `max` is not greater than `min`: `autoSize.max: 8 is not greater than min (40)`.
- `step` is not greater than 0: `autoSize.step: 0 is not greater than 0`.
- `sizes` is an empty array: `autoSize.sizes: expected at least one size`.
- `sizes` contains a number that is not greater than 0: `autoSize.sizes: -1 is not greater than 0`.

## Examples

```js
const amount = new TextView();
amount.text = '¥ 12,345,678.90';
amount.maxLines = 1;
amount.layout = { width: 'matchParent' };
amount.autoSize = { min: 12, max: 40, step: 1 };
```

**Effect**: After being put in an activity, `amount` uses 40 dp when it fits on one line, and steps down one step at a time when it doesn't, to a minimum of 12 dp.

```js
const badge = new TextView();
badge.text = '99+';
badge.maxLines = 1;
badge.autoSize = { sizes: [12, 16, 20] };
const size = badge.autoSize;
if (size !== null && 'sizes' in size) console.log(size.sizes.join(', '));
```

**Result**: The console prints `12, 16, 20`. After being put in an activity, the text size is only ever one of these three.

```js
application.addEventListener('activitycreate', (e) => {
  const root = new LinearLayout();
  root.orientation = 'vertical';
  const line = new TextView();
  line.text = 'autosize autosize autosize autosize autosize autosize autosize autosize';
  line.maxLines = 1;
  line.textSize = 40;
  line.autoSize = { min: 6, max: 40, step: 1 };
  root.addView(line);
  e.activity.contentView = root;

  setTimeout(() => {
    console.log(line.textSize, line.resolvedTextSize);
    line.textSize = 30;
    line.autoSize = null;
    setTimeout(() => {
      console.log(line.resolvedTextSize);
    }, 500);
  }, 500);
});
```

**Result**: It first prints `40` and a number smaller than 40, which is the shrunk text size; then it prints `30`: after turning it off, the `textSize` written while it was on is what's used.

## Corresponding Android API

`TextView.setAutoSizeTextTypeUniformWithConfiguration(min, max, step, unit)`, `setAutoSizeTextTypeUniformWithPresetSizes(sizes, unit)` and `setAutoSizeTextTypeWithDefaults(AUTO_SIZE_TEXT_TYPE_NONE)`. Java's several setters and getters are combined into this one property in JS; the unit is dp, and when `fontScaling` is `true` it is like using `COMPLEX_UNIT_SP`. Java ignores `setTextSize()` while auto-sizing is on, and after it is turned off the text size stays at the shrunk one; in Nacre, turning it off returns to `textSize`.

## See also

- [`textSize`](textsize.md): the text size when there is no automatic scaling
- [`resolvedTextSize`](resolvedtextsize.md): the text size actually used to draw
- [`maxLines`](maxlines.md): limit the number of lines
- [Displaying text](../../guides/text.md)
