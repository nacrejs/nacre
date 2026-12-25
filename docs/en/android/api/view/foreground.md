---
type: reference
native: "android.view.View#setForeground"
---

# `View`: `foreground` property

The **`foreground`** property is the [`Drawable`](../drawable.md) drawn over the view's content: laid over text, images and child views, such as a layer of semi-transparent mask or the ripple shown on press.

## Value

A `Drawable`, or `null`.

- Readable: yes. What you read back is the object you wrote.
- Writable: yes. It can be written while the view is free.
- Default: `null`, no foreground.
- The foreground fills the whole area of the view. The same `Drawable` can be used on several views at once, and when you change its properties, every view changes with it.

### Invalid values

When it is neither a `Drawable` nor `null`, it throws `TypeError` and the value doesn't change, for example `foreground: expected a Drawable, got Object`. `undefined` gives `null`.

## Examples

```js
const photo = new ImageView();
photo.foreground = new ColorDrawable('#00000040');
console.log(photo.foreground instanceof ColorDrawable);
```

**Result**: The console prints `true`. After it is put in an activity, the image is covered with a layer of black at 25% opacity and looks darker.

```js
const row = new TextView();
row.text = 'Settings';
row.foreground = new RippleDrawable('#00000020');
row.addEventListener('click', () => {
  console.log('Tapped Settings');
});
```

**Effect**: After it is put in an activity, when `row` is pressed, a gray ripple appears over the text.

## Corresponding Android API

`View.setForeground(Drawable)` and `getForeground()`.

## See also

- [`background`](background.md): the `Drawable` drawn behind the content
- [`RippleDrawable`](../ripple-drawable.md): the ripple shown on press
