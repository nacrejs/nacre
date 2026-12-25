---
type: reference
native: "android.widget.LinearLayout#setGravity"
---

# `LinearLayout`: `gravity` property

The **`gravity`** property decides which side the children stick to as a whole inside the `LinearLayout`. For example, a row of buttons as a whole pushed to the right, or a column of text as a whole vertically centered.

## Value

An array of strings: at most one name per direction, and in addition two clipping switches.

| Direction | Name | Effect |
| --- | --- | --- |
| Horizontal | `'start'` | Sticks to the start side. The left in left-to-right languages |
| Horizontal | `'end'` | Sticks to the end side. The right in left-to-right languages |
| Horizontal | `'centerHorizontal'` | Centered horizontally |
| Horizontal | `'fillHorizontal'` | Stretched to fill horizontally |
| Vertical | `'top'` | Sticks to the top |
| Vertical | `'bottom'` | Sticks to the bottom |
| Vertical | `'centerVertical'` | Centered vertically |
| Vertical | `'fillVertical'` | Stretched to fill vertically |
| Clipping | `'clipHorizontal'` | The part beyond the left and right edges is clipped |
| Clipping | `'clipVertical'` | The part beyond the top and bottom edges is clipped |

- Readable: yes. What you read back is a frozen copy of the array you wrote, in the same order. Changing the original array after writing doesn't change `gravity`.
- Writable: yes. It can be written while the view is free, and takes effect once the view is put into an activity.
- Default: `['start', 'top']`.
- When only one direction is written, the other direction uses its default: writing only `['centerHorizontal']` sticks to the top vertically. Reading it back still gives `['centerHorizontal']`.

How it divides the work with a child's own [`layout.gravity`](../view/layout.md#gravity):

- Along the layout direction (horizontal in a row, vertical in a column), the children are laid out one after another and can only move as a whole, which this `gravity` decides. Measured: in a row 240 dp wide with only one child 48 dp wide, writing `['end']` puts the child at the far right.
- In the other direction, a child that has written `layout.gravity` follows its own, and one that hasn't follows this `gravity`.
- When the remaining space along the layout direction is divided with `weight`, there is no remaining space, and the `gravity` in that direction has no visible effect.

Invalid values (the whole assignment has no effect, and the value doesn't change):

- An unrecognized name (including `'left'`, `'right'`, `'center'`) prints a warning: `[Nacre] gravity has no value "left"; expected one of: centerHorizontal / fillHorizontal / start / end / top / bottom / centerVertical / fillVertical / clipHorizontal / clipVertical, ignored`.
- Two names written for the same direction print a warning: `[Nacre] gravity: "top" and "bottom" are both vertical; give at most one per direction, ignored`.
- Not an array (writing only `'top'`, for example) throws `TypeError`: `gravity: expected an array of names, got "top"`.

## Examples

```js
const actions = new LinearLayout();
actions.gravity = ['end', 'centerVertical'];
actions.layout = { width: 'matchParent', height: 56 };
const cancel = new TextView();
const ok = new TextView();
cancel.text = 'Cancel';
ok.text = 'OK';
actions.addView(cancel);
actions.addView(ok);
console.log(actions.gravity.join(','));
```

**Effect**: The console prints `end,centerVertical`. After `actions` is put into an activity, the labels "Cancel" and "OK" sit together on the right, vertically centered in the row 56 dp high.

```js
const bar = new LinearLayout();
try {
  // @ts-expect-error The type check requires an array
  bar.gravity = 'end';
} catch (err) {
  console.log(err instanceof TypeError, bar.gravity.join(','));
}
```

**Result**: The console prints `true start,top`: writing just a string throws `TypeError`, and the value is still the default.

## Corresponding Android API

`LinearLayout.setGravity(int)` and `getGravity()`. Java's bit mask `Gravity.END | Gravity.CENTER_VERTICAL` is written here as the array `['end', 'centerVertical']`. Horizontally there are only `'start'` and `'end'`, which follow the writing direction, and no `Gravity.LEFT` or `Gravity.RIGHT`; `Gravity.CENTER`, which covers both directions, is written as `['centerHorizontal', 'centerVertical']`. Java reads back a value with the other direction filled in; here what you wrote is read back.

## See also

- [`View`: `layout`](../view/layout.md#gravity): which side a child itself sticks to
- [`orientation`](orientation.md): a row or a column
- [`FrameLayout`](../frame-layout.md): has no overall `gravity`; each child decides for itself
