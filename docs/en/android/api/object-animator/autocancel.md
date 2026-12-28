---
type: reference
native: "android.animation.ObjectAnimator#setAutoCancel"
---

# `ObjectAnimator`: `autoCancel` property

The **`autoCancel`** property says whether, when this animator starts playing, it cancels other `ObjectAnimator`s that are playing on the same view and the same property.

## Value

A boolean.

- Readable: yes.
- Writable: yes. It can be written at any time. It is converted with `Boolean()`.
- Default: `false`.
- `true`: when playback starts, other `ObjectAnimator`s that are playing on the target view with the same [`propertyName`](propertyname.md) are canceled. The canceled one dispatches `cancel` and `end`.
- `false`: other animators are not canceled.

## Examples

```js
application.addEventListener('activitycreate', (e) => {
  const card = new TextView(e.activity);
  const open = new ObjectAnimator({ target: card, propertyName: 'translationX', values: [0, 200], autoCancel: true });
  const close = new ObjectAnimator({ target: card, propertyName: 'translationX', values: [0], autoCancel: true });
  console.log(open.autoCancel, close.autoCancel);
});
```

**Result**: The console prints `true true`. After the card is put in an activity, calling `close.start()` while `open` is playing cancels `open`, and the card goes from its current position back to 0.

## Corresponding Android API

`ObjectAnimator.setAutoCancel(boolean)`.

## See also

- [`View.animate()`](../view.md#instance-methods): a later call on the same property automatically takes over from an earlier one
