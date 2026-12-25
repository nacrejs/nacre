---
type: reference
native: "android.view.ScaleGestureDetector#setQuickScaleEnabled"
---

# `ScaleGestureDetector`: `isQuickScaleEnabled` property

The **`isQuickScaleEnabled`** property says whether to recognize the one-finger quick scale: tap once, hold the second tap without lifting, and drag down to enlarge or drag up to reduce.

## Value

A boolean.

- Readable: yes.
- Writable: yes. It can be written at any time, including when the detector isn't attached to a view.
- Default: `true`.
- `true`: quick scale is recognized, and `scalebegin`, `scale` and `scaleend` are dispatched.
- `false`: a tap followed by dragging on the second tap doesn't dispatch scale events. Two-finger scaling is still recognized as usual.
- The value you write is converted as truthy or falsy: `0` gives `false` and `'false'` gives `true`.

Measured on a Pixel 6 (Android 17): with `true`, tapping once and dragging the second tap down 300 pixels gives `scalebegin`, 33 `scale` events and `scaleend`, in that order, and the last `scaleFactor` is 1.0145; after writing `false`, doing the same gives no scale events.

## Examples

```js
const area = new FrameLayout();
const scaler = new ScaleGestureDetector();
scaler.isQuickScaleEnabled = false;
scaler.addEventListener('scale', (e) => {
  console.log(e.scaleFactor);
});
scaler.view = area;
```

**Effect**: After `area` is put in an activity, the factor is printed only when two fingers scale; a tap followed by dragging on the second tap prints nothing.

## Corresponding Android API

`ScaleGestureDetector.setQuickScaleEnabled(boolean)` and `isQuickScaleEnabled()`.

## See also

- [`isStylusScaleEnabled`](isstylusscaleenabled.md)
- [`scale`](scale-event.md)
