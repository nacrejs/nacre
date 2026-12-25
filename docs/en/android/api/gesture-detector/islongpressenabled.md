---
type: reference
native: "android.view.GestureDetector#setIsLongpressEnabled"
---

# `GestureDetector`: `isLongpressEnabled` property

The **`isLongpressEnabled`** property says whether holding still counts as a long press: when it is `true`, holding long enough dispatches [`longpress`](longpress-event.md).

## Value

A boolean.

- Readable: yes.
- Writable: yes. It can be written at any time, including when the detector isn't attached to a view.
- Default: `true`.
- `true`: after a finger is pressed down and doesn't move, `longpress` is dispatched once [`ViewConfiguration.longPressTimeout`](../view-configuration/longpresstimeout.md) has passed.
- `false`: `longpress` is never dispatched, however long the press is held. [`showpress`](showpress-event.md) is dispatched as usual.
- The value you write is converted as truthy or falsy: `0` gives `false` and `'false'` gives `true`.

On a Pixel 6 (Android 17), holding for 1 second: with `true` the events are `down`, `showpress`, `longpress` in that order; with `false` only `down` and `showpress`.

## Examples

```js
const row = new TextView();
row.text = 'Recognizes taps and drags, not long presses';
const detector = new GestureDetector();
detector.isLongpressEnabled = false;
detector.addEventListener('pan', (e) => {
  console.log('Pan', e.deltaX.toFixed(1), e.deltaY.toFixed(1));
});
detector.view = row;
```

**Effect**: After `row` is put in an activity, holding still and then starting to drag doesn't make the detector recognize a long press first; `pan` is dispatched as usual while dragging.

## Corresponding Android API

`GestureDetector.setIsLongpressEnabled(boolean)` and `isLongpressEnabled()`.

## See also

- [`longpress`](longpress-event.md)
- [`ViewConfiguration.longPressTimeout`](../view-configuration/longpresstimeout.md)
