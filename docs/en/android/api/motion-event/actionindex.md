---
type: reference
native: "android.view.MotionEvent#getActionIndex"
---

# `MotionEvent`: `actionIndex` property

The read-only **`actionIndex`** property says which finger has just been pressed down or just lifted: its index in [`pointers`](pointers.md).

## Value

An integer, or `null`.

- Readable: yes.
- Writable: no. Assigning to it throws `TypeError`.
- In `touchstart` it is the index of the finger that has just been pressed down, and in `touchend` it is the index of the finger that is lifting. With only one finger it is `0`.
- In `touchmove` and `touchcancel` it is `null`: these two kinds of event aren't a particular finger being pressed down or lifted.
- When another finger is pressed down while fingers are already down, the `actionIndex` of `touchstart` points to the newly pressed finger, which isn't necessarily `0`.
- When created with [`new MotionEvent()`](constructor.md) without it, it is `null`.

## Examples

```js
const pad = new TextView();
pad.addEventListener('touchstart', (e) => {
  const index = e.actionIndex;
  if (index === null) return;
  const finger = e.pointers[index];
  console.log('A finger was pressed down, id', finger.id, ', now', e.pointers.length, 'in total');
});
```

**Effect**: After `pad` is put in an activity, pressing one finger down prints `A finger was pressed down, id 0 , now 1 in total` in the console.

## Corresponding Android API

`MotionEvent.getActionIndex()`. Java returns `0` for `ACTION_MOVE` and `ACTION_CANCEL`; here it is `null`.

## See also

- [`pointers`](pointers.md)
- [`touchstart`](../view/touchstart-event.md), [`touchend`](../view/touchend-event.md)
