---
type: reference
native: "android.view.View#setBackground"
---

# `View`: `background` property

The **`background`** property is the [`Drawable`](../drawable.md) drawn behind the view's content: fill color, rounded corners, border, gradient and the ripple shown on press all depend on it. It fills the whole area of the view.

## Value

A `Drawable`, or `null`.

- Readable: yes. What you read back is the object you wrote; `view.background === d` is `true`.
- Writable: yes. It can be written while the view is free.
- Default: `null`, no background, and the view is transparent.
- What can be written is a subclass of `Drawable`: [`ColorDrawable`](../color-drawable.md), [`GradientDrawable`](../gradient-drawable.md), [`RippleDrawable`](../ripple-drawable.md), [`BitmapDrawable`](../bitmap-drawable.md), [`AnimatedImageDrawable`](../animated-image-drawable.md).
- The same `Drawable` can be the background of several views at once. When you change its properties, every view using it changes, with no need to write `background` again.
- After the view is put in an activity, the runtime converts the dp in the `Drawable` to pixels with that activity's density. When the user changes the display size it converts again with the new density, and your code doesn't need to handle it.
- Writing the background doesn't change the view's padding: `paddingTop` and the others are still the values written.
- The default outline ([`outlineProvider`](outlineprovider.md) is `'background'`) takes the shape of the background, and the shadow and the clipping of [`clipToOutline`](cliptooutline.md) follow it.

### Invalid values

When it is neither a `Drawable` nor `null`, it throws `TypeError` and the value doesn't change:

- A color string: `background: expected a Drawable, got "#ff0000"`. A fill color has to be written as `new ColorDrawable('#ff0000')`.
- A plain object: `background: expected a Drawable, got Object`.
- A view: `background: expected a Drawable, got View`.

`undefined` gives `null`.

## Examples

```js
const box = new View();
const fill = new ColorDrawable('#336699');
box.background = fill;
console.log(box.background === fill);
```

**Result**: The console prints `true`. After it is put in an activity, `box` is a block of `#336699` blue.

```js
const card = new GradientDrawable();
card.color = '#ffffff';
card.cornerRadius = 12;
const first = new TextView();
first.text = 'First';
first.background = card;
const second = new TextView();
second.text = 'Second';
second.background = card;
card.color = '#f5f5f5';
```

**Effect**: After they are put in an activity, both pieces of text have a light gray background with 12 dp rounded corners. The last line changes the color of `card`, and both views change with it.

## Corresponding Android API

`View.setBackground(Drawable)` and `getBackground()`. There is no `setBackgroundColor()`: write `view.background = new ColorDrawable(color)`. In Java one `Drawable` should be used by only one view at a time; here it can be given to several views, and lengths are in dp.

## See also

- [`foreground`](foreground.md): the `Drawable` drawn over the content
- [`Drawable`](../drawable.md): the kinds that can be used as a background
- [Set backgrounds, rounded corners, borders and shadows](../../guides/appearance.md)
