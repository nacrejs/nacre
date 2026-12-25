---
type: reference
native: "android.view.WindowInsetsAnimation#getAlpha"
---

# `WindowInsetsAnimation`: `alpha` property

The read-only **`alpha`** property is, in this animation, the opacity right now of what is on the kinds of insets that are moving (such as the keyboard), from 0 to 1. 0 is fully transparent and 1 is fully opaque.

## Value

A number between 0 and 1, without a unit.

- Readable: yes.
- Writable: no. Assigning to it throws `TypeError`.
- Updated to the value of that moment before each event is dispatched. If you hold the animation object and read it elsewhere, you get the value at the most recent event.
- On a Pixel 6 (Android 17, Gboard), when the keyboard pops up, it is 1 at `prepare` and `start`.

## Examples

```js
application.addEventListener('activitycreate', (e) => {
  const activity = e.activity;
  activity.addEventListener('windowinsetsanimationstart', (ev) => {
    console.log(ev.animation?.alpha);
  });
});
```

**Result**: On a Pixel 6, tap the input field to bring up the keyboard, and it prints `1`.

## Corresponding Android API

`WindowInsetsAnimation.getAlpha()`.

## See also

- [`interpolatedFraction`](interpolatedfraction.md)
- [`WindowInsetsAnimation`](../window-insets-animation.md)
