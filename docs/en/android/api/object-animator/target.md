---
type: reference
native: "android.animation.ObjectAnimator#setTarget"
---

# `ObjectAnimator`: `target` property

The **`target`** property is the view the animation changes.

## Value

A view ([`View`](../view.md) or one of its subclasses).

- Readable: yes. You read back the same view you wrote.
- Writable: yes. It can be written at any time, and a free view is fine.
- Default: none; it must be given when constructing.
- When playback starts ([`start()`](../animator/start.md), [`end()`](../animator/end.md), [`reverse()`](../value-animator/reverse.md)), it must be attached to a window, otherwise `DOMException` (`InvalidStateError`) is thrown.
- If it leaves the activity during playback (it is taken out of the tree, or the activity is destroyed), that play is canceled, and [`cancel`](../animator/cancel-event.md) and [`end`](../animator/end-event.md) are dispatched. Its property stays, in JS, at the value from the moment it left, and is still that value when put back in an activity.
- While not playing, the animator doesn't keep the target view or the activity it is in alive in memory.
- Changing the target during playback takes effect on the next play.

### Invalid values

Not a view: throws `TypeError`, and the value doesn't change. A plain object reports `target: expected a View, got Object`; `null` reports `target: expected a View, got null`.

## Examples

```js
application.addEventListener('activitycreate', (e) => {
  const first = new TextView(e.activity);
  const second = new TextView(e.activity);
  const nudge = new ObjectAnimator({ target: first, propertyName: 'translationX', values: [0, 16] });
  nudge.target = second;
  console.log(nudge.target === second);
});
```

**Result**: The console prints `true`. The next `start()` changes `second`.

## Corresponding Android API

`ObjectAnimator.setTarget(Object)` and `getTarget()`. The target in Java can be any object; in JS it can only be a view, and can't be `null`.

## See also

- [`propertyName`](propertyname.md): which of its properties to change
- [Native classes](../native-classes.md#views-require-an-activity-to-construct): free and attached
