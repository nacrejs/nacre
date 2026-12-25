---
type: reference
native: "androidx.constraintlayout.widget.ConstraintLayout#setMaxHeight"
---

# `ConstraintLayout`: `maxHeight` property

The **`maxHeight`** property is the maximum height of a `ConstraintLayout` when its own height is `'wrapContent'`, in [dp](../units.md). When the children add up to something taller, it is still at most this tall. `null` means no limit.

## Value

A number greater than 0, or `null`.

- Readable: yes. What you read back is the value you wrote.
- Writable: yes. It can be written while the view is free, and takes effect once the view is put into an activity.
- Default: `null`, no limit.
- The value you write is converted with `Number()`. `null` and `undefined` both go back to `null`.

Invalid values (the value doesn't change):

- A value that can't be converted to a finite number throws `TypeError`: `maxHeight: expected a finite number, got NaN`.
- 0 or a negative number throws `RangeError`: `maxHeight: 0 is not greater than 0`.

Notes:

- It only takes effect when the `ConstraintLayout`'s [`layout.height`](../view/layout.md#width-and-height) is `'wrapContent'`. When a concrete dp value or `'matchParent'` is written, the height follows what is written.
- With `maxWidth` set to 40 and a child 80 dp wide inside, the laid-out width is 40 dp; `maxHeight` works the same way on the height.
- Children that go beyond are placed according to their constraints, and the part beyond the `ConstraintLayout` is clipped; see [`clipChildren`](../view-group/clipchildren.md).

## Examples

```js
const bubble = new ConstraintLayout();
bubble.layout = { width: 'wrapContent', height: 'wrapContent' };
bubble.maxHeight = 120;
const text = new TextView();
text.text = 'A message that may be very long';
text.layout = { constraints: { start: 'parent', top: 'parent' } };
bubble.addView(text);
console.log(bubble.maxHeight);
bubble.maxHeight = null;
console.log(bubble.maxHeight);
```

**Result**: The console prints `120` first and then `null`: writing `null` goes back to no limit.

## Corresponding Android API

`ConstraintLayout.setMaxHeight(int)` and `getMaxHeight()`. Java's unit is pixels, and no limit is `Integer.MAX_VALUE`; here the unit is dp, and no limit is written as `null`.

## See also

- [`minHeight`](minheight.md): the minimum height
- [`maxWidth`](maxwidth.md): the maximum width
- [`ConstraintLayout`](../constraint-layout.md): all members
