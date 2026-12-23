---
type: reference
native: UISlider.maximumTrackTintColor
---

# `UISlider`: `maximumTrackTintColor` property

The **`maximumTrackTintColor`** property is the color of the track to the right of the slider's thumb. It represents the part not yet selected.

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
slider.maximumTrackTintColor = UIColor.systemGrayColor;
```

**Effect**: The track to the right of the thumb is gray. **Not verified in the simulator.**

## Corresponding iOS API

`UISlider.maximumTrackTintColor`.

## See also

- [`minimumTrackTintColor`](minimumtracktintcolor.md): the color of the track to the left of the thumb
- [Colors](../ui-color.md)
