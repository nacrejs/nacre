---
type: reference
native: UISlider.minimumTrackTintColor
---

# `UISlider`: `minimumTrackTintColor` property

The **`minimumTrackTintColor`** property is the color of the track to the left of the slider's thumb. It represents the selected part.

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
slider.minimumTrackTintColor = UIColor.systemOrangeColor;
```

**Effect**: The track to the left of the thumb is orange. **Not verified in the simulator.**

## Corresponding iOS API

`UISlider.minimumTrackTintColor`.

## See also

- [`maximumTrackTintColor`](maximumtracktintcolor.md): the color of the track to the right of the thumb
- [Colors](../ui-color.md)
