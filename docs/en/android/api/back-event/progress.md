---
type: reference
native: "androidx.activity.BackEventCompat#getProgress"
---

# `BackEvent`: `progress` property

The read-only **`progress`** property is how far the back gesture has gone, from 0 to 1.

## Value

A number, 0 to 1.

- Read-only. Assigning to it throws `TypeError`.
- When the back button is pressed, the `progress` of [`backstart`](../activity/backstart-event.md) is `0`, and right after it comes [`back`](../activity/back-event.md), with no `backprogress`.
- When swiping from the edge, the `progress` of `backstart` and of every [`backprogress`](../activity/backprogress-event.md) is between 0 and 1, and it grows as the finger moves inward.
- On a Pixel 6 (Android 17), swiping inward from the left edge once and letting go produced 16 `backprogress` events, with `progress` going from 0 to 0.435. `progress` doesn't necessarily reach 1 when you let go.

## Examples

```js
application.addEventListener('activitycreate', (e) => {
  const activity = e.activity;
  const panel = new TextView();
  panel.text = 'Details';
  panel.paddingTop = 80;
  activity.contentView = panel;
  activity.handlesBack = true;

  activity.addEventListener('backprogress', (ev) => {
    panel.alpha = 1 - ev.progress * 0.5;
  });
  activity.addEventListener('backcancel', () => {
    panel.alpha = 1;
  });
});
```

**Effect**: When swiping inward from the edge, "Details" fades along with the finger; letting go after swiping back to the edge restores full opacity.

## Corresponding Android API

`BackEventCompat.getProgress()`.

## See also

- [`BackEvent`](../back-event.md)
- [`backprogress`](../activity/backprogress-event.md)
- [Handle the back button and the back gesture](../../guides/back.md)
