---
type: reference
native: "android.view.View#setAlpha"
---

# `View`: `alpha` property

The **`alpha`** property is the view's opacity: 0 is fully transparent, 1 is fully opaque. The view becomes transparent together with its background and child views.

## Value

A number, 0 to 1, which can be fractional.

- Readable: yes.
- Writable: yes. It can be written while the view is free.
- Default: `1`.
- Writing 0 only makes it invisible; the view still takes up its place in the layout. To remove the place too, use [`visibility`](visibility.md).
- Animations also change it: [`animate()`](animate.md) and [`ObjectAnimator`](../object-animator.md). While the view is in an activity, what you read is the system's current value, and halfway through an animation you read an in-between value; when the view is taken out, the value at that moment stays in JS.

### Invalid values

- Not a finite number (`'abc'`, `NaN`, `undefined`): throws `TypeError`, for example `alpha: expected a finite number, got "abc"`.
- Not between 0 and 1: throws `RangeError`, for example `alpha: expected a number between 0 and 1, got 1.5`. Java's 0–255 style (`255`) is also this case.
- After a throw the value doesn't change. A number in a string is converted as usual: `'0.5'` gives 0.5. `null` gives 0.

## Examples

```js
const box = new View();
box.alpha = 0.3;
console.log(box.alpha);
```

**Result**: The console prints `0.3`. After it is put in an activity, `box` is 30% opaque.

```js
const toast = new TextView();
toast.text = 'Saved';
toast.alpha = 0;
application.addEventListener('activitycreate', async (e) => {
  e.activity.contentView = toast;
  await toast.animate({ alpha: 1 }, { duration: 200 });
  console.log(toast.alpha);
});
```

**Effect**: "Saved" fades in over 200 ms. When the animation finishes, the console prints `1`.

## Corresponding Android API

`View.setAlpha(float)` and `getAlpha()`, with the same range.

## See also

- [`visibility`](visibility.md): hide a view
- [`Drawable`: `alpha`](../drawable/alpha.md): change the opacity of just one `Drawable`
- [Making views move](../../guides/animation.md)
