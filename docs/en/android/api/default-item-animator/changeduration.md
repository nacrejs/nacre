---
type: reference
native: "androidx.recyclerview.widget.RecyclerView.ItemAnimator#setChangeDuration"
---

# `DefaultItemAnimator`: `changeDuration` property

The **`changeDuration`** property is how long the cross-fade animation takes, in milliseconds: when an item's id is unchanged but its `viewType` changed, the old row fades out and the new row fades in.

## Value

A number, 0 or greater, in milliseconds.

- Readable: yes.
- Writable: yes. It can be written at any time, and what you read back is the value you wrote. It can be fractional, and is rounded to a whole millisecond when handed to the system.
- Default: `250`.
- When the list using it is in an activity, a change takes effect immediately, and the next change plays with the new duration. When several lists use the same `DefaultItemAnimator`, they all take effect together.
- 0 means no transition, going straight to the final look.
- It is used only when [`supportsChangeAnimations`](supportschangeanimations.md) is `true`.
- On a Pixel 6 (Android 17), with all four durations slowed to 5 times the default, the cross-fade took a little over a second.

### Invalid values

- Not a finite number (`'x'`, `NaN`, `undefined`): throws `TypeError`, for example `changeDuration: expected a finite number, got "x"`.
- A negative number: throws `RangeError`, for example `changeDuration: expected a number not less than 0, got -1`.
- After a throw the value doesn't change.

## Examples

```js
const list = new RecyclerView();
const animator = list.itemAnimator;
if (animator !== null) {
  animator.changeDuration = 500;
  console.log(animator.changeDuration);
}
```

**Result**: The console prints `500`. After that, the cross-fade animation on this list takes 500 milliseconds.

## Corresponding Android API

`RecyclerView.ItemAnimator.setChangeDuration(long)` and `getChangeDuration()`.

## See also

- [`DefaultItemAnimator`](../default-item-animator.md): what each of the four animations is
- [`itemAnimator`](../recycler-view/itemanimator.md)
- [Units](../units.md#time-milliseconds)
