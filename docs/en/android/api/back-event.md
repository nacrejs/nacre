---
type: reference
native: androidx.activity.BackEventCompat
status: partial
---

# `BackEvent`

**`BackEvent`** is the event object for [`Activity`](activity.md)'s `backstart` and `backprogress` events (dispatched when `activity.handlesBack === true` on Android 14+). Coordinates are in **native physical pixels (`px`)**.

**Inheritance**: [`Event`](event.md) → `BackEvent`

## Constructor

```js
new BackEvent(type, init?)
```

- `type`: `string`.
- `init`: optional `{ progress?: number, touchX?: number | null, touchY?: number | null, swipeEdge?: 'left' | 'right' | 'none', cancelable?: boolean }`.

## Instance properties

Also inherits properties from [`Event`](event.md).

| Property | Description |
| --- | --- |
| `progress` <small>read-only</small> | Gesture progress from 0 to 1 |
| `touchX` <small>read-only</small> | Touch x-coordinate in window native `px`, or `null` when triggered without touch (such as Back key) |
| `touchY` <small>read-only</small> | Touch y-coordinate in window native `px`, or `null` when triggered without touch |
| `swipeEdge` <small>read-only</small> | Edge where the gesture started: `'left'`, `'right'`, or `'none'` |

## Events using this class

| Target | Events |
| --- | --- |
| [`Activity`](activity.md) | `backstart`, `backprogress` |

Completion (`back`) and cancellation (`backcancel`) dispatch plain [`Event`](event.md) instances.

## Example

```js
application.addEventListener('activitycreate', (e) => {
  const activity = e.activity;
  activity.handlesBack = true;
  activity.addEventListener('backprogress', (ev) => {
    console.log(ev.swipeEdge, ev.progress, ev.touchX, ev.touchY);
  });
});
```

## Corresponding Android API

`androidx.activity.BackEventCompat`. Coordinates `touchX` and `touchY` are in native `px` (`null` when not touch-driven), and `swipeEdge` is a string enum.

## See also

- [`Activity`](activity.md): `handlesBack` and back events
- [Handling Back and back gestures](../guides/back.md)
- [Units](units.md): native `px`
