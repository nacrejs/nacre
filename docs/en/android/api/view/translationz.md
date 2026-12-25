---
type: reference
native: "android.view.View#setTranslationZ"
---

# `View`: `translationZ` property

The **`translationZ`** property raises the view a further distance above [`elevation`](elevation.md), in [dp](../units.md). The view's actual height is the sum of the two, and the shadow and the occlusion between views are worked out from this sum.

## Value

A number, in dp, which can be fractional or negative.

- Readable: yes.
- Writable: yes. It can be written while the view is free.
- Default: `0`.
- `elevation` is the view's height at rest, and `translationZ` suits temporary lifts, such as floating up while pressed and dropping back after release.
- Animations also change it: [`animate()`](animate.md) and [`ObjectAnimator`](../object-animator.md). While the view is in an activity, what you read is the system's current value, and halfway through an animation you read an in-between value; when the view is taken out, the value at that moment stays in JS.

### Invalid values

Not a finite number (`'x'`, `NaN`, `undefined`): throws `TypeError`, for example `translationZ: expected a finite number, got "x"`, and the value doesn't change. A number in a string is converted as usual.

## Examples

```js
const card = new View();
card.elevation = 4;
card.translationZ = 2;
console.log(card.elevation + card.translationZ);
```

**Result**: The console prints `6`. After it is put in an activity, `card` casts its shadow at a height of 6 dp.

```js
const tile = new TextView();
tile.text = 'Drag me';
tile.elevation = 2;
tile.addEventListener('longclick', () => {
  tile.animate({ translationZ: 8 }, { duration: 150 });
});
```

**Effect**: When `tile` is long-pressed, it rises a further 8 dp over 150 ms, and the shadow gets bigger.

## Corresponding Android API

`View.setTranslationZ(float)` and `getTranslationZ()`. Java takes pixels; here it is dp.

## See also

- [`elevation`](elevation.md): the height at rest
- [Set backgrounds, rounded corners, borders and shadows](../../guides/appearance.md)
