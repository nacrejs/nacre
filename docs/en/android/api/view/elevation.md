---
type: reference
native: "android.view.View#setElevation"
---

# `View`: `elevation` property

The **`elevation`** property is the height at which the view floats, in [dp](../units.md). When the height is greater than 0, the system draws a shadow under the view, and the shape of the shadow is the view's outline ([`outlineProvider`](outlineprovider.md)).

## Value

A number, in dp, which can be fractional or negative.

- Readable: yes.
- Writable: yes. It can be written while the view is free.
- Default: `0`, no shadow.
- The view's actual height is `elevation` plus [`translationZ`](translationz.md). Within the same parent, a higher view is drawn above a lower one.
- The default outline is the shape of the background, so to get a shadow, the view needs a [`background`](background.md) filled with a color, such as a [`GradientDrawable`](../gradient-drawable.md) with `color` set; a background with rounded corners casts a shadow with rounded corners.
- For the color of the shadow, see [`outlineAmbientShadowColor`](outlineambientshadowcolor.md) and [`outlineSpotShadowColor`](outlinespotshadowcolor.md).
- [`ObjectAnimator`](../object-animator.md) can change it. While the view is in an activity, what you read is the system's current value, and halfway through an animation you read an in-between value; when the view is taken out, the value at that moment stays in JS.

### Invalid values

Not a finite number (`'abc'`, `NaN`, `undefined`): throws `TypeError`, for example `elevation: expected a finite number, got undefined`, and the value doesn't change. A number in a string is converted as usual: `'12'` gives 12.

## Examples

```js
const card = new TextView();
card.text = 'A floating card';
const bg = new GradientDrawable();
bg.color = '#ffffff';
bg.cornerRadius = 12;
card.background = bg;
card.elevation = 8;
console.log(card.elevation);
```

**Result**: The console prints `8`. After it is put in an activity, there is a shadow with rounded corners under the white rounded card.

## Corresponding Android API

`View.setElevation(float)` and `getElevation()`. Java takes pixels; here it is dp. Java's `getZ()` has no separate property here; it equals `elevation + translationZ`.

## See also

- [`translationZ`](translationz.md): raise it further above `elevation`
- [`outlineProvider`](outlineprovider.md): where the shape of the shadow comes from
- [Set backgrounds, rounded corners, borders and shadows](../../guides/appearance.md)
