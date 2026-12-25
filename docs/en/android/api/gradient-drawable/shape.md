---
type: reference
native: "android.graphics.drawable.GradientDrawable#setShape"
---

# `GradientDrawable`: `shape` property

The **`shape`** property is the shape a [`GradientDrawable`](../gradient-drawable.md) draws. The shape fills the area the `Drawable` covers; for example, used as a background, it is the size of the view.

## Value

One of the strings below:

| Value | Shape |
| --- | --- |
| `'rectangle'` | A rectangle. Rounded corners can be added with [`cornerRadius`](cornerradius.md) and [`cornerRadii`](cornerradii.md) |
| `'oval'` | An ellipse touching all four sides. A circle when the area is square |
| `'line'` | A horizontal line across the middle, drawn with the border ([`strokeWidth`](strokewidth.md), [`strokeColor`](strokecolor.md)) |
| `'ring'` | A ring. The size is decided by [`innerRadius`](innerradius.md) and [`thickness`](thickness.md), or their ratios |

- Readable: yes.
- Writable: yes. It can be written at any time; every view using it changes with it.
- Default: `'rectangle'`.

### Invalid values

It doesn't throw. The console prints a warning listing all the available names, and the value doesn't change:

```
[Nacre] shape has no value "circle"; expected one of: rectangle / oval / line / ring, ignored
```

To draw a circle, write `'oval'` and make the view's width and height equal.

## Examples

```js
const avatar = new View();
avatar.layout = { width: 40, height: 40 };
const circle = new GradientDrawable();
circle.shape = 'oval';
circle.color = '#cfd8dc';
avatar.background = circle;
console.log(circle.shape);
```

**Result**: The console prints `oval`. After it is put in an activity, `avatar` is a gray circle 40 dp in diameter.

```js
const divider = new View();
divider.layout = { width: 'matchParent', height: 9 };
const line = new GradientDrawable();
line.shape = 'line';
line.strokeWidth = 1;
line.strokeColor = '#e0e0e0';
line.strokeDashWidth = 4;
line.strokeDashGap = 4;
divider.background = line;
```

**Effect**: After it is put in an activity, there is a 1 dp light gray dashed line in the middle of `divider`.

## Corresponding Android API

`GradientDrawable.setShape(int)` and `getShape()`. `GradientDrawable.OVAL` is written `'oval'`, and the others likewise.

## See also

- [`cornerRadius`](cornerradius.md): rounded corners of a rectangle
- [`innerRadius`](innerradius.md), [`thickness`](thickness.md): the size of a ring
