---
type: reference
native: "androidx.recyclerview.widget.ItemTouchHelper.Callback#getSwipeThreshold"
---

# `RecyclerView`: `swipeThreshold` property

The **`swipeThreshold`** property says how far an item must be swiped out before letting go counts as swiping it away.

## Value

A number, 0 to 1, as a fraction of the row's width (or height).

- Readable: yes.
- Writable: yes. It can be written while the view is free.
- Default: `0.5`: letting go after swiping out more than half swipes the item away; letting go before half makes it spring back.
- Make it smaller and the item is removed with a smaller swipe; make it larger and it has to be swiped farther.
- On a quick flick, the item may be swiped away even if it didn't reach this fraction.

### Invalid values

- Not a finite number (`'x'`, `NaN`): throws `TypeError`, for example `swipeThreshold: expected a finite number, got "x"`.
- Less than 0 or greater than 1: throws `RangeError`, for example `swipeThreshold: expected a number between 0 and 1, got 1.5`.
- After a throw the value doesn't change.

## Examples

```js
const list = new RecyclerView();
list.swipeDirections = ['left'];
list.swipeThreshold = 0.3;
console.log(list.swipeThreshold);
```

**Result**: The console prints `0.3`. After the list is put in an activity, letting go after swiping more than 30% out to the left swipes the item away.

## Corresponding Android API

`ItemTouchHelper.Callback.getSwipeThreshold(ViewHolder)`. Java has you subclass `Callback` and override it, and it can differ per item; in JS there is one value for the whole list.

## See also

- [`moveThreshold`](movethreshold.md): how far it must be dragged before swapping places
- [`swipeDirections`](swipedirections.md)
