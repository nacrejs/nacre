---
type: reference
native: AVCaptureSession.isRunning
---

# `AVCaptureSession`: `isRunning` property

The **`isRunning`** property indicates whether the session is capturing right now.

## Value

A boolean.

| Value | Meaning |
| --- | --- |
| `true` | Capturing: the camera is on and the metadata output is recognizing |
| `false` | Not capturing |

- Read-only. Assigning to it throws `TypeError`.
- `false` for a new session.
- `true` after [`startRunning()`](startrunning.md) fulfills, and `false` after [`stopRunning()`](stoprunning.md) fulfills.
- [`start`](start-event.md) fires when it becomes `true`, and [`stop`](stop-event.md) fires when it becomes `false`.
- To check whether the session is interrupted by the system (such as an incoming call or the app going to the background), read [`isInterrupted`](isinterrupted.md).

## Examples

```js
const session = new AVCaptureSession();
console.log(session.isRunning);
session.addEventListener('start', () => console.log('Now', session.isRunning));
```

**Effect**: first prints `false`. Later, when the session starts capturing, prints `Now true`.

## Corresponding iOS API

`AVCaptureSession.running` (the getter is `isRunning`). In ObjC you learn that it changed through key-value observing; here, listen for the `start` and `stop` events.

## See also

- [`start`](start-event.md), [`stop`](stop-event.md)
- [`isInterrupted`](isinterrupted.md): whether the session is interrupted
