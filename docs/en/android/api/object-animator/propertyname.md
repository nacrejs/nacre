---
type: reference
native: "android.animation.ObjectAnimator#setPropertyName"
---

# `ObjectAnimator`: `propertyName` property

The **`propertyName`** property is the name of the property of the target view that the animation changes.

## Value

One of these strings:

| Value | What it changes | Unit |
| --- | --- | --- |
| `'alpha'` | [`alpha`](../view.md#instance-properties): opacity | A ratio from 0 to 1 |
| `'translationX'` | [`translationX`](../view.md#instance-properties): translation to the right | `px` |
| `'translationY'` | [`translationY`](../view.md#instance-properties): translation downward | `px` |
| `'translationZ'` | [`translationZ`](../view.md#instance-properties): lift on top of `elevation` | `px` |
| `'scaleX'` | [`scaleX`](../view.md#instance-properties): horizontal scale | A multiplier |
| `'scaleY'` | [`scaleY`](../view.md#instance-properties): vertical scale | A multiplier |
| `'rotation'` | [`rotation`](../view.md#instance-properties): clockwise rotation in the screen plane | Degrees |
| `'rotationX'` | [`rotationX`](../view.md#instance-properties): rotation around the horizontal axis | Degrees |
| `'rotationY'` | [`rotationY`](../view.md#instance-properties): rotation around the vertical axis | Degrees |
| `'elevation'` | [`elevation`](../view.md#instance-properties): height above the parent view, with a shadow | `px` |
| `'scrollX'` | [`scrollX`](../view.md#instance-properties): horizontal scroll position | `px` |
| `'scrollY'` | [`scrollY`](../view.md#instance-properties): vertical scroll position | `px` |

- Readable: yes.
- Writable: yes. It can be written at any time. After changing the property, the next play changes the new property.
- Default: none; it must be given when constructing.
- `scrollX` and `scrollY` are rounded to whole pixels.

### Invalid values

Writing a name that isn't in the table doesn't throw. The console prints a warning and the value doesn't change:

```
[Nacre] propertyName has no value "nope"; expected one of: alpha / translationX / translationY / translationZ / scaleX / scaleY / rotation / rotationX / rotationY / elevation / scrollX / scrollY, ignored
```

A wrong `options.propertyName` in the constructor throws `TypeError`.

When you change it to `'alpha'`, the existing `values` are checked; if `values` has a number outside 0 to 1, a `RangeError` (`alpha must be between 0 and 1`) is thrown immediately.

## Examples

```js
application.addEventListener('activitycreate', (e) => {
  const box = new TextView(e.activity);
  const move = new ObjectAnimator({ target: box, propertyName: 'translationX', values: [0, 48] });
  move.propertyName = 'translationY';
  console.log(move.propertyName);
});
```

**Result**: The console prints `translationY`. After `box` is put in an activity and `move.start()` is called, `box` moves down 48 px and its horizontal position doesn't change.

## Corresponding Android API

`ObjectAnimator.setPropertyName(String)` and `getPropertyName()`, or `setProperty(View.TRANSLATION_X)`. Java looks up any property that has a setter by name; JS only recognizes the table above.

## See also

- [`values`](values.md): in this property's unit
