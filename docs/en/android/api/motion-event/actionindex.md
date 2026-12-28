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
- In `touchstart` it is the index of the finger that has just been pressed down, and in `touchend` it is the index of the finger that is lifting. On single-finger presses or lifts it is `0` when reported, and `null` on `touchmove` and `touchcancel`.
- In `touchmove` and `touchcancel` it is `null`: these two kinds of event aren't a particular finger being pressed down or lifted.
- When another finger is pressed down while fingers are already down, the `actionIndex` of `touchstart` points to the newly pressed finger, which isn't necessarily `0`.
- When created with [`new MotionEvent()`](constructor.md) without it, it is `null`.

## Examples

```js
application.addEventListener('activitycreate', (e) => {
  const pad = new TextView(e.activity);
  pad.addEventListener('touchstart', (ev) => {
    const index = ev.actionIndex ?? 0;
    const finger = ev.pointers[index];
    if (!finger) return;
    console.log('A finger was pressed down, id', finger.id, ', now', ev.pointers.length, 'in total');
  });
  e.activity.setContentView(pad);
});
```

**Effect**: After `pad` is put in an activity, pressing down prints the pointer id and total number of pointers on screen.

## Corresponding Android API

`MotionEvent.getActionIndex()`. Java returns `0` for `ACTION_MOVE` and `ACTION_CANCEL`; here it is `null`.

## See also

- [`pointers`](pointers.md)
- [`touchstart`](../view.md#events), [`touchend`](../view.md#events)
