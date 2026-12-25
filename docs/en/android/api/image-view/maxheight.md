---
type: reference
native: "android.widget.ImageView#setMaxHeight"
---

# `ImageView`: `maxHeight` property

The **`maxHeight`** property is how tall the view can be at most when [`adjustViewBounds`](adjustviewbounds.md) adjusts the view's size to the image's ratio, in [dp](../units.md).

## Value

A number, 0 or greater, which can be fractional; or `null`.

- Readable: yes. What you read back is the number of dp you wrote.
- Writable: yes. It can be written while the view is free.
- Default: `null`, no limit on the height.
- It only takes effect when `adjustViewBounds` is `true`. When it is `false`, writing it doesn't affect layout.
- When the height is held back by it, the width shrinks with it following the image's aspect ratio.
- When handed to the system it is rounded to whole pixels, and a nonzero value is at least 1 pixel. See [Units](../units.md#fractions).

### Invalid values

- Not a finite number (`'abc'`, `NaN`): throws `TypeError`, for example `maxHeight: expected a finite number, got "abc"`.
- A negative number: throws `RangeError`, for example `maxHeight: expected a number not less than 0, got -1`.
- After a throw the value doesn't change. A number in a string is converted as usual: `'50'` gives 50. `undefined` is the same as `null`.

## Examples

```js
const poster = new ImageView();
poster.layout = { width: 'wrapContent', height: 'wrapContent' };
poster.adjustViewBounds = true;
poster.maxHeight = 200;
poster.maxHeight = null;
console.log(poster.maxHeight);
```

**Result**: The console prints `null`. Writing `null` removed the limit on the height.

## Corresponding Android API

`ImageView.setMaxHeight(int)` and `getMaxHeight()`. Java's unit is pixels; here it is dp. Java uses `Integer.MAX_VALUE` for no limit; here it is `null`.

## See also

- [`maxWidth`](maxwidth.md): limits the width
- [`adjustViewBounds`](adjustviewbounds.md): adjusts the view's size to the image's ratio
