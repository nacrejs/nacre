---
type: reference
native: "android.graphics.drawable.RippleDrawable#RippleDrawable(ColorStateList,Drawable,Drawable)"
---

# `RippleDrawable`: `mask` property

The **`mask`** property is the [`Drawable`](../drawable.md) that limits the area of the ripple: the ripple is drawn only where it is opaque. The `mask` itself isn't shown, its color doesn't matter, and only where it is opaque counts.

## Value

A `Drawable`, or `null`.

- Readable: yes. What you read back is the object you wrote.
- Writable: yes. It can be written at any time, including while the `RippleDrawable` is already used on a view.
- Default: `null`: the ripple is limited to the area of [`content`](content.md); when there is no `content` either, it is limited to the area of the view.

### Invalid values

It throws, and the value doesn't change:

- Neither a `Drawable` nor `null`: throws `TypeError`, for example `mask: expected a Drawable, got Object`.
- What is written is this `RippleDrawable` itself, or a `Drawable` that contains it a few levels down (which would form a cycle): throws `DOMException`, with `name` `'HierarchyRequestError'` and the message `Failed to set the 'mask' property on 'RippleDrawable': the drawable contains this one`.

`undefined` gives `null`.

## Examples

```js
const shape = new GradientDrawable();
shape.color = '#000000';
shape.cornerRadius = 8;
const ripple = new RippleDrawable('#3366cc60');
ripple.mask = shape;
console.log(ripple.mask === shape, ripple.content);
```

**Result**: The console prints `true null`. Used as a background, it is transparent normally, and when pressed the blue ripple is limited to within a rectangle with 8 dp rounded corners.

## Corresponding Android API

Java gives the mask at construction (the third parameter of `new RippleDrawable(color, content, mask)`), or with `setDrawableByLayerId(android.R.id.mask, d)`. Here it is a writable property.

## See also

- [`content`](content.md): the base under the ripple
- [`radius`](radius.md): the maximum radius of the ripple
