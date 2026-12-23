---
type: reference
native: UISlider.thumbTintColor
---

# `UISlider`: `thumbTintColor` property

The **`thumbTintColor`** property is the color of the slider's thumb.

## Value

A [`UIColor`](../ui-color.md) object, or `null`.

- Readable and writable.
- Defaults to `null`, which means the system default color is used.
- Accepts only a `UIColor` object or `null` on write; reads back a `UIColor` object or `null`.
- Writing `null` returns to the system default color.

This property has no change notification; only your code changes it.

### Invalid values

Writing a non-`UIColor` value (other than `null`) throws `TypeError`, and the property keeps its previous value; see [Colors](../ui-color.md#type-validation).

## Examples

```js
const slider = new UISlider();
slider.thumbTintColor = UIColor.whiteColor;
```

**Effect**: The thumb is white. **Not verified in the simulator.**

## Corresponding iOS API

`UISlider.thumbTintColor`.

## See also

- [`minimumTrackTintColor`](minimumtracktintcolor.md): the color of the track
- [Colors](../ui-color.md)
