---
type: reference
native: UISwitch.onTintColor
---

# `UISwitch`: `onTintColor` property

The **`onTintColor`** property is the color of the track when the switch is on.

## Value

A [`UIColor`](../ui-color.md) object, or `null`.

- Readable and writable.
- The default is `null`, meaning the system green.
- Accepts only a `UIColor` object or `null` on write; reads back a `UIColor` object or `null`.
- Writing `null` returns to the system default color.
- The color of the track when off isn't affected by it.

This property has no change notification; only your code changes it.

### Invalid values

Writing a non-`UIColor` value (other than `null`) throws `TypeError`, and the property keeps its old value; see [Colors](../ui-color.md#type-validation).

## Examples

```js
const sw = new UISwitch();
sw.isOn = true;
sw.onTintColor = UIColor.systemIndigoColor;
```

**Effect**: The switch's track is purple. **Not verified in the simulator.**

## Corresponding iOS API

`UISwitch.onTintColor`.

## See also

- [`thumbTintColor`](thumbtintcolor.md): the color of the thumb
- [Colors](../ui-color.md)
