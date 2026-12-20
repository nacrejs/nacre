---
type: reference
native: UISwitch.thumbTintColor
---

# `UISwitch`: `thumbTintColor` property

The **`thumbTintColor`** property is the color of the switch's thumb.

## Value

A [`UIColor`](../ui-color.md) object, or `null`.

- Readable and writable.
- The default is `null`, meaning the system default color.
- Accepts only a `UIColor` object or `null` on write; reads back a `UIColor` object or `null`.
- Writing `null` returns to the system default color.

This property has no change notification; only your code changes it.

### Invalid values

Writing a non-`UIColor` value (other than `null`) throws `TypeError`, and the property keeps its old value; see [Colors](../ui-color.md#type-validation).

## Examples

```js
const sw = new UISwitch();
sw.thumbTintColor = UIColor.systemYellowColor;
```

**Effect**: The thumb is yellow. **Not verified in the simulator.**

## Corresponding iOS API

`UISwitch.thumbTintColor`.

## See also

- [`onTintColor`](ontintcolor.md): the color of the track when on
- [Colors](../ui-color.md)
