---
type: reference
native: "android.widget.TextView#setShadowLayer"
---

# `TextView`: `textShadow` property

The **`textShadow`** property is the shadow of the text: behind each character, a copy of the character in the shadow color is drawn with an offset and a blur.

## Value

`null`, or an object with four members, `{ radius, dx, dy, color }`:

| Member | Type | Description |
| --- | --- | --- |
| `radius` | A number, 0 or greater | The blur radius, in dp. The larger it is, the more the shadow spreads |
| `dx` | A number | The horizontal offset, in dp. Positive is to the right |
| `dy` | A number | The vertical offset, in dp. Positive is downward |
| `color` | A [color](../colors.md) string | The color of the shadow |

- Readable: yes. What you read back is a frozen copy with only these four members, and `color` is the string you wrote. Changing the original object after writing doesn't change the property.
- Writable: yes. It can be written while the view is free.
- Default: `null`, no shadow.
- All four members have to be written. To remove the shadow, write `null`.
- The offsets and radius are in dp and don't change with the system's font size.

### Invalid values

- Not an object and not `null`: throws `TypeError`, for example `textShadow: expected null or { radius, dx, dy, color }, got 5`.
- A member missing: throws `TypeError`, for example `textShadow: required member color is missing; expected { radius, dx, dy, color }`.
- `radius`, `dx` or `dy` is not a finite number: throws `TypeError`, for example `textShadow.dx: expected a finite number, got NaN`.
- `radius` is negative: throws `RangeError`, for example `textShadow.radius: -1 is negative; expected 0 or more`.
- `color` is not a valid color: no exception is thrown, a warning is printed to the console, for example `[Nacre] textShadow.color: "nope" is not a valid color, ignored`.
- In each of these cases, the value stays as it was.

## Examples

```js
const caption = new TextView();
caption.text = 'Text on an image';
caption.textColor = '#ffffff';
caption.textShadow = { radius: 4, dx: 0, dy: 1, color: '#00000080' };
const shadow = caption.textShadow;
if (shadow !== null) console.log(shadow.radius, shadow.color);
```

**Result**: The console prints `4 #00000080`. After being put in an activity, the white text has a semi-transparent black shadow around it, offset 1 dp downward, so it stays readable on a light image.

```js
const title = new TextView();
title.textShadow = { radius: 2, dx: 1, dy: 1, color: '#000' };
title.textShadow = null;
console.log(title.textShadow);
```

**Result**: The console prints `null`. The shadow is removed.

## Corresponding Android API

`TextView.setShadowLayer(float radius, float dx, float dy, int color)`, read with `getShadowRadius()`, `getShadowDx()`, `getShadowDy()` and `getShadowColor()`. In JS the four are combined into one property, the lengths are dp, not pixels, and you write `null` to remove the shadow.

## See also

- [`textColor`](textcolor.md): the color of the text
- [Colors](../colors.md): how to write a color
- [Set a background, corners, a border and a shadow](../../guides/appearance.md): the shadow of the view itself
