---
type: reference
native: "androidx.recyclerview.widget.ItemTouchHelper.Callback#getMoveThreshold"
---

# `RecyclerView`: `moveThreshold` property

The **`moveThreshold`** property says how far the item being dragged must pass its neighbor before swapping places with it.

## Value

A number, 0 to 1, as a fraction of the row's height (or width).

- Readable: yes.
- Writable: yes. It can be written while the view is free.
- Default: `0.5`: once it has passed half of the neighboring item, they swap places, and [`itemmove`](itemmove-event.md) is dispatched.
- Make it smaller and a slight drag swaps; make it larger and it has to be dragged farther.

### Invalid values

- Not a finite number (`'x'`, `NaN`): throws `TypeError`, for example `moveThreshold: expected a finite number, got "x"`.
- Less than 0 or greater than 1: throws `RangeError`, for example `moveThreshold: expected a number between 0 and 1, got -0.1`.
- After a throw the value doesn't change.

## Examples

```js
const list = new RecyclerView();
list.dragDirections = ['up', 'down'];
list.moveThreshold = 0.25;
console.log(list.moveThreshold);
```

**Result**: The console prints `0.25`.

## Corresponding Android API

`ItemTouchHelper.Callback.getMoveThreshold(ViewHolder)`. Java has you subclass `Callback` and override it, and it can differ per item; in JS there is one value for the whole list.

## See also

- [`swipeThreshold`](swipethreshold.md): how far it must be swiped to count as swiped away
- [`itemmove`](itemmove-event.md)
