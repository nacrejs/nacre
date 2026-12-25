---
type: reference
native: "android.graphics.drawable.RippleDrawable#RippleDrawable(ColorStateList,Drawable,Drawable)"
---

# `RippleDrawable`: `content` property

The **`content`** property is the [`Drawable`](../drawable.md) drawn under the ripple: the base that is always shown, such as a button's fill color and rounded corners. Without a [`mask`](mask.md), the ripple is also limited to its area.

## Value

A `Drawable`, or `null`.

- Readable: yes. What you read back is the object you wrote.
- Writable: yes. It can be written at any time, including while the `RippleDrawable` is already used on a view; after the change, every view using it changes with it.
- Default: `null`: no base, transparent normally.
- Changing a property of `content` itself (such as its color) changes the base under the ripple too.

### Invalid values

It throws, and the value doesn't change:

- Neither a `Drawable` nor `null`: throws `TypeError`, for example `content: expected a Drawable, got Object`.
- What is written is this `RippleDrawable` itself, or a `Drawable` that contains it a few levels down (which would form a cycle): throws `DOMException`, with `name` `'HierarchyRequestError'` and the message `Failed to set the 'content' property on 'RippleDrawable': the drawable contains this one`.

`undefined` gives `null`.

## Examples

```js
const base = new GradientDrawable();
base.color = '#e8e8ff';
base.cornerRadius = 24;
const ripple = new RippleDrawable('#00000040');
ripple.content = base;
console.log(ripple.content === base);
```

**Result**: The console prints `true`. Used as a background, it is a light purple rounded base normally, and when pressed the ripple is limited to within the rounded corners.

```js
const ripple2 = new RippleDrawable('#000000');
try {
  ripple2.content = ripple2;
} catch (err) {
  if (err instanceof DOMException) console.log(err.name);
}
```

**Result**: The console prints `HierarchyRequestError`.

## Corresponding Android API

Java's `RippleDrawable` can only be given its content at construction: the second parameter of `new RippleDrawable(color, content, mask)`. Here it is a writable property.

## See also

- [`mask`](mask.md): limit the area of the ripple
- [`GradientDrawable`](../gradient-drawable.md): often used as the base
