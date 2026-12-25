---
type: reference
native: "android.view.ViewConfiguration#getScaledTouchSlop"
---

# `ViewConfiguration`: `touchSlop` property

The read-only **`touchSlop`** property is how far a finger has to move from where it was pressed to count as a pan, in dp. A move that doesn't exceed this distance still counts as a tap.

## Value

A number, in [dp](../units.md).

- Readable: yes.
- Writable: no. Assigning to it throws `TypeError`.
- It is a value in a snapshot read from [`activity.viewConfiguration`](../activity/viewconfiguration.md) and doesn't change once read. Reading `activity.viewConfiguration` after the activity is destroyed gives the values as they were when it was destroyed.
- On a Pixel 6 (Android 17) it is `8`.

## Examples

```js
application.addEventListener('activitycreate', (e) => {
  const card = new TextView();
  card.text = 'Drag me';
  e.activity.contentView = card;
  let startX = 0;
  let startY = 0;
  let dragging = false;
  card.addEventListener('touchstart', (t) => {
    startX = t.pointers[0].screenX;
    startY = t.pointers[0].screenY;
    dragging = false;
  });
  card.addEventListener('touchmove', (t) => {
    const p = t.pointers[0];
    const slop = e.activity.viewConfiguration.touchSlop;
    if (!dragging && Math.hypot(p.screenX - startX, p.screenY - startY) > slop) {
      dragging = true;
      console.log('Drag started');
    }
  });
});
```

**Effect**: With a finger pressed on `card` and moved slightly, the console prints nothing; once it has moved more than `touchSlop` (8 dp on a Pixel 6), `Drag started` is printed once.

## Corresponding Android API

`ViewConfiguration.get(context).getScaledTouchSlop()`. Java returns pixels; here it is converted to dp.

## See also

- [`ViewConfiguration`](../view-configuration.md)
- [`pagingTouchSlop`](pagingtouchslop.md): the distance used for turning pages
- [Responding to touch and gestures](../../guides/touch.md#using-the-systems-thresholds)
