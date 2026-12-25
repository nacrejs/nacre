---
type: reference
native: "androidx.recyclerview.widget.RecyclerView.ItemAnimator#setRemoveDuration"
---

# `DefaultItemAnimator`: `removeDuration` property

The **`removeDuration`** property is how long the animation of a removed item fading out takes, in milliseconds.

## Value

A number, 0 or greater, in milliseconds.

- Readable: yes.
- Writable: yes. It can be written at any time, and what you read back is the value you wrote. It can be fractional, and is rounded to a whole millisecond when handed to the system.
- Default: `120`.
- When the list using it is in an activity, a change takes effect immediately, and the next change plays with the new duration. When several lists use the same `DefaultItemAnimator`, they all take effect together.
- 0 means no transition, going straight to the final look.
- With swipe to dismiss, the animation of the row springing back to its original position when the swipe is canceled also uses this duration. See [Drag to reorder and swipe to dismiss](../../guides/list-drag-and-swipe.md).

### Invalid values

- Not a finite number (`'x'`, `NaN`, `undefined`): throws `TypeError`, for example `removeDuration: expected a finite number, got "x"`.
- A negative number: throws `RangeError`, for example `removeDuration: expected a number not less than 0, got -1`.
- After a throw the value doesn't change.

## Examples

```js
const list = new RecyclerView();
const animator = list.itemAnimator;
if (animator !== null) {
  animator.removeDuration = 240;
  console.log(animator.removeDuration);
}
```

**Result**: The console prints `240`. After that, the animation of a removed item fading out on this list takes 240 milliseconds.

## Corresponding Android API

`RecyclerView.ItemAnimator.setRemoveDuration(long)` and `getRemoveDuration()`.

## See also

- [`DefaultItemAnimator`](../default-item-animator.md): what each of the four animations is
- [`itemAnimator`](../recycler-view/itemanimator.md)
- [Units](../units.md#time-milliseconds)
