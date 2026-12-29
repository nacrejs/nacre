---
type: reference
native: "android.view.MotionEvent#obtain"
---

# `MotionEvent()` constructor

The **`MotionEvent()`** constructor creates a [`MotionEvent`](../motion-event.md).

The runtime creates it itself when the system dispatches a touch event. App code can use it to build an event object and dispatch it with [`dispatchEvent()`](../event-target/dispatchevent.md) to try out listeners.

## Syntax

```
new MotionEvent(type)
new MotionEvent(type, { pointers, actionIndex, downTime, eventTime, history, cancelable })
```

### Parameters

**`type`**

The event name, a string. Any name works; the system dispatches `'touchstart'`, `'touchmove'`, `'touchend'`, and `'touchcancel'`.

**`options.pointers`**

Optional. Corresponds to [`pointers`](pointers.md): the fingers on the screen, an array in which each item is a finger. If omitted or not an array, it is `[]`. Coordinates are in `px`; omitted or non-finite fields are filled with defaults and normalized into frozen objects:

| Field | When omitted or invalid |
| --- | --- |
| `id` | `0` |
| `x`, `y` | `0` |
| `screenX`, `screenY` | Same as that item's `x`, `y` |
| `pressure` | `1` |
| `size`, `touchMajor`, `touchMinor`, `toolMajor`, `toolMinor`, `orientation` | `0` |
| `toolType` | `'unknown'` |

**`options.actionIndex`**

Optional. Corresponds to [`actionIndex`](actionindex.md): the index in `pointers` of the finger that has just been pressed down or just lifted, an integer, or `null`. Converted with `Number()` and truncated: `'1'` gives `1`. If omitted or `null`, it is `null`.

**`options.downTime`**, **`options.eventTime`**

Optional. Correspond to [`downTime`](downtime.md) and [`eventTime`](eventtime.md): the time the first finger was pressed down and the time of this event, in milliseconds. Converted with `Number()`. If omitted, it is `0`.

**`options.history`**

Optional. Corresponds to [`history`](history.md): the samples accumulated before this event, an array in which each item is `{ eventTime, pointers }`, earliest first. If omitted or not an array, it is `[]`. Each sample is filled with defaults and frozen at construction.

**`options.cancelable`**

Optional boolean. The default is `false`.

### Return value

A new `MotionEvent`. `pointers` and `history` are frozen arrays.

### Exceptions

**`TypeError`**

- No event name passed: `Failed to construct 'MotionEvent': 1 argument required, but only 0 present.`
- `downTime` or `eventTime` can't be converted to a finite number, for example `MotionEvent: init.downTime must be a finite number, got "abc"`.
- Called as a function, without `new`.

## Examples

```js
application.addEventListener('activitycreate', (e) => {
  const label = new TextView(e.activity);
  label.addEventListener('touchstart', (ev) => {
    console.log(ev.pointers[0].x, ev.pointers[0].toolType);
  });
  label.dispatchEvent(new MotionEvent('touchstart', {
    pointers: [{ id: 1, x: 50, y: 80, toolType: 'finger' }],
    actionIndex: 0,
    cancelable: true,
  }));
});
```

**Result**: The console prints `50 finger`. `dispatchEvent()` only calls the listeners in JS; the system doesn't think a finger was pressed down.

## Corresponding Android API

`MotionEvent.obtain(downTime, eventTime, action, pointerCount, pointerProperties, pointerCoords, …)`. In JS the event name replaces `action`, a finger's id, tool and coordinates are written in the same object, and coordinates are in `px`; historical samples are written in `history`, and there is no `addBatch()`.

## See also

- [`MotionEvent`](../motion-event.md)
- [`dispatchEvent()`](../event-target/dispatchevent.md)
