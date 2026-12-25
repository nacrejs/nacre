---
type: reference
native: "androidx.activity.BackEventCompat#getSwipeEdge"
---

# `BackEvent`: `swipeEdge` property

The read-only **`swipeEdge`** property is which edge of the screen the back gesture came in from.

## Value

A string:

| Value | Meaning |
| --- | --- |
| `'left'` | Swiping right from the left edge |
| `'right'` | Swiping left from the right edge |
| `'none'` | There is no edge; the back button was pressed |

- Read-only. Assigning to it throws `TypeError`.

## Examples

```js
application.addEventListener('activitycreate', (e) => {
  const activity = e.activity;
  activity.handlesBack = true;
  activity.addEventListener('backstart', (ev) => {
    console.log(ev.swipeEdge === 'none' ? 'Pressed the back button' : 'Swiped in from the ' + ev.swipeEdge + ' edge');
  });
});
```

**Effect**: When the back button is pressed it prints `Pressed the back button`; when swiping inward from the left edge it prints `Swiped in from the left edge`.

## Corresponding Android API

`BackEventCompat.getSwipeEdge()`. Java uses integer constants: `EDGE_LEFT` is written `'left'`, `EDGE_RIGHT` is written `'right'`, and `EDGE_NONE` is written `'none'`.

## See also

- [`BackEvent`](../back-event.md)
- [`backstart`](../activity/backstart-event.md)
