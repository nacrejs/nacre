---
type: reference
native: "android.view.ScaleGestureDetector#setStylusScaleEnabled"
---

# `ScaleGestureDetector`: `isStylusScaleEnabled` property

The **`isStylusScaleEnabled`** property says whether to recognize scaling with a stylus: dragging while holding the button on the stylus.

## Value

A boolean.

- Readable: yes.
- Writable: yes. It can be written at any time, including when the detector isn't attached to a view.
- Default: `true`.
- `true`: dragging while holding the stylus button dispatches scale events.
- `false`: scaling with a stylus isn't recognized.
- The value you write is converted as truthy or falsy: `''` gives `false`.

## Examples

```js
const canvas = new FrameLayout();
const scaler = new ScaleGestureDetector();
scaler.isStylusScaleEnabled = false;
scaler.view = canvas;
console.log(scaler.isStylusScaleEnabled);
```

**Result**: The console prints `false`. On a drawing view, dragging while holding the stylus button doesn't scale the canvas.

## Corresponding Android API

`ScaleGestureDetector.setStylusScaleEnabled(boolean)` and `isStylusScaleEnabled()`.

## See also

- [`isQuickScaleEnabled`](isquickscaleenabled.md)
