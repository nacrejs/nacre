---
type: reference
native: android.view.Choreographer
---

# `Choreographer`

**`Choreographer`** coordinates with Android's display VSync timing to schedule frame callbacks synchronized with the next display frame or cancel pending callbacks.

**Inheritance**: `Choreographer` does not inherit from any class.

## Constructor

Cannot be constructed with `new`. `new Choreographer()` throws `TypeError`; call `Choreographer.getInstance()` instead.

## Static methods

| Method | Description |
| --- | --- |
| `Choreographer.getInstance()` | Returns the `Choreographer` singleton for the main thread |

## Instance methods

| Method | Description |
| --- | --- |
| `postFrameCallback(callback)` | Schedules `(frameTimeNanos: number) => void` for the next VSync frame and returns a numeric cancellation `token` |
| `removeFrameCallback(token)` | Cancels a pending frame callback identified by `token` |

## Example

```js
const ch = Choreographer.getInstance();

const cancelMe = ch.postFrameCallback(() => {
  console.log('will not run');
});
ch.removeFrameCallback(cancelMe);

ch.postFrameCallback((frameTimeNanos) => {
  console.log('frame timestamp (ns):', frameTimeNanos);
});
```

## Corresponding Android API

`android.view.Choreographer`: `getInstance()`, `postFrameCallback(FrameCallback)`, and `removeFrameCallback(FrameCallback)`.

## See also

- [`requestAnimationFrame()`](request-animation-frame.md): Web-standard frame callback with millisecond timestamps
- [Units](units.md)
