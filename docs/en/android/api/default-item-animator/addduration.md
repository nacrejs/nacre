---
type: reference
native: "androidx.recyclerview.widget.RecyclerView.ItemAnimator#setAddDuration"
---

# `DefaultItemAnimator`: `addDuration` property

The **`addDuration`** property is how long the animation of a newly added item fading in takes, in milliseconds.

## Value

A number, 0 or greater, in milliseconds.

- Readable: yes.
- Writable: yes. It can be written at any time, and what you read back is the value you wrote. It can be fractional, and is rounded to a whole millisecond when handed to the system.
- Default: `120`.
- When the list using it is in an activity, a change takes effect immediately, and the next change plays with the new duration. When several lists use the same `DefaultItemAnimator`, they all take effect together.
- 0 means no transition, going straight to the final look.
- On a Pixel 6 (Android 17), with all four durations slowed to 5 times the default, a newly added item faded in slowly over about a second.

### Invalid values

- Not a finite number (`'x'`, `NaN`, `undefined`): throws `TypeError`, for example `addDuration: expected a finite number, got "x"`.
- A negative number: throws `RangeError`, for example `addDuration: expected a number not less than 0, got -1`.
- After a throw the value doesn't change.

## Examples

```js
const list = new RecyclerView();
const animator = list.itemAnimator;
if (animator !== null) {
  animator.addDuration = 240;
  console.log(animator.addDuration);
}
```

**Result**: The console prints `240`. After that, the animation of a newly added item fading in on this list takes 240 milliseconds.

## Corresponding Android API

`RecyclerView.ItemAnimator.setAddDuration(long)` and `getAddDuration()`.

## See also

- [`DefaultItemAnimator`](../default-item-animator.md): what each of the four animations is
- [`itemAnimator`](../recycler-view/itemanimator.md)
- [Units](../units.md#time-milliseconds)
