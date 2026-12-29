---
type: reference
native: "android.view.MotionEvent#getHistorySize"
---

# `MotionEvent`: `history` property

The read-only **`history`** property holds the samples accumulated after the previous event and before this one. When a finger moves, the screen samples more often than the runtime dispatches `touchmove`, and the positions in between are put here.

## Value

A frozen array, earliest first. Each item is a sample:

| Field | Description |
| --- | --- |
| `eventTime` | The time of this sample, in milliseconds |
| `pointers` | The position of each finger at that time, in the same order as the [`pointers`](pointers.md) of this event. Each item has `x`, `y`, `pressure`, `size`, `touchMajor`, `touchMinor`, `toolMajor`, `toolMinor` and `orientation`, with the same meanings and units (`px`, radians) as the fields of the same name in `pointers` |

- Readable: yes.
- Writable: no. Assigning to it throws `TypeError`.
- A finger in a sample has no `id`, `screenX`, `screenY` or `toolType`: the same index is the same finger in `pointers`.
- When no samples have accumulated, it is `[]`.
- When created with [`new MotionEvent()`](constructor.md) without it, it is `[]`.

## Examples

When drawing the line a finger has traveled, draw the points in `history` first and then the point of this event, so the line has no gaps:

```js
application.addEventListener('activitycreate', (e) => {
  const canvas = new View(e.activity);
  /** @type {{ x: number, y: number }[]} */
  const points = [];
  canvas.addEventListener('touchmove', (ev) => {
    for (const sample of ev.history) {
      points.push({ x: sample.pointers[0].x, y: sample.pointers[0].y });
    }
    points.push({ x: ev.pointers[0].x, y: ev.pointers[0].y });
    console.log('Recorded', points.length, 'points in total');
  });
  e.activity.setContentView(canvas);
});
```

**Effect**: After `canvas` is put in an activity, while a finger moves on it, `points` records every sample point (`px`) the finger passes through, in chronological order.

## Corresponding Android API

`MotionEvent.getHistorySize()` and `getHistoricalX(i, h)`, `getHistoricalY(i, h)`, `getHistoricalEventTime(h)` and so on. `event.getHistoricalX(i, h)` is written `event.history[h].pointers[i].x`, in `px`.

## See also

- [`pointers`](pointers.md)
- [`touchmove`](../view.md#events)
