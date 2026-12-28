---
type: reference
native: "android.view.MotionEvent#getPointerCount"
---

# `MotionEvent`: `pointers` property

The read-only **`pointers`** property holds every finger (Android calls them pointers) on the screen when this event happened: its position, how hard it presses, its contact area, its id and what is touching.

## Value

A frozen array in which each item is a finger:

| Field | Description |
| --- | --- |
| `id` | The finger's id, usually starting at 0. The id of the same finger doesn't change from press to lift |
| `x`, `y` | The position relative to the top-left corner of the view, in `px`, possibly fractional |
| `screenX`, `screenY` | The position relative to the top-left corner of the screen, in `px` |
| `pressure` | How hard it presses, usually between 0 and 1, but it can exceed 1 |
| `size` | The contact area, a ratio between 0 and 1 converted by the device |
| `touchMajor`, `touchMinor` | The major and minor axes of the ellipse where the finger touches the screen, in `px` |
| `toolMajor`, `toolMinor` | The major and minor axes of the ellipse of the touch tool itself, in `px` |
| `orientation` | The orientation of the ellipse, in radians (matching Android's `getOrientation()`) |
| `toolType` | What is touching, see the table below |

The values of `toolType`:

| Value | Meaning |
| --- | --- |
| `'finger'` | A finger |
| `'stylus'` | The tip of a stylus |
| `'eraser'` | The eraser end of a stylus |
| `'mouse'` | A mouse |
| `'unknown'` | The system doesn't know |

- Readable: yes.
- Writable: no. Assigning to it throws `TypeError`.
- Events dispatched by the system have at least one finger. In `touchend` it includes the finger that is lifting.
- When a finger is pressed down and then moves outside the view, this view still receives events, and `x` and `y` can be negative or larger than the view's width and height.
- The index of the same finger may differ between two consecutive events (after another finger lifts). To recognize the same finger, compare `id`, not the index.
- When created with [`new MotionEvent()`](constructor.md), each item is validated, filled with defaults, and frozen; without `pointers` it is `[]`.

## Examples

```js
application.addEventListener('activitycreate', (e) => {
  const pad = new TextView(e.activity);
  pad.text = 'Press me';
  pad.addEventListener('touchstart', (ev) => {
    for (const p of ev.pointers) {
      console.log(p.id, p.x.toFixed(1), p.y.toFixed(1), p.screenX.toFixed(1), p.screenY.toFixed(1), p.toolType);
    }
  });
  e.activity.setContentView(pad);
});
```

**Effect**: After `pad` is put in an activity, pressing down with one finger prints one line in the console: `0`, the `px` position relative to `pad`, the `px` position relative to the screen, `finger`. The `screenY` relative to the screen is larger than `y` by the part above `pad`.

## Corresponding Android API

`MotionEvent.getPointerCount()` and the index-based `getPointerId(i)`, `getX(i)`, `getY(i)`, `getRawX(i)`, `getRawY(i)`, `getPressure(i)`, `getSize(i)`, `getTouchMajor(i)`, `getTouchMinor(i)`, `getToolMajor(i)`, `getToolMinor(i)`, `getOrientation(i)`, `getToolType(i)`. Lengths stay in native pixels (`px`) and `orientation` stays in radians; `toolType` is a string with the `TOOL_TYPE_` prefix removed: `TOOL_TYPE_FINGER` is written `'finger'`.

## See also

- [`actionIndex`](actionindex.md): which one has just been pressed down or just lifted
- [`history`](history.md): the samples between two events
- [Units](../units.md)
