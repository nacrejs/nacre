---
type: reference
native: UISegmentedControl.selectedSegmentTintColor
---

# `UISegmentedControl`: `selectedSegmentTintColor` property

The **`selectedSegmentTintColor`** property is the color of the highlight behind the selected segment.

## Value

A [`UIColor`](../ui-color.md) object, or `null`.

- Readable and writable.
- The default is `null`: the system default color.
- Accepts only a `UIColor` object or `null` on write; reads back a `UIColor` object or `null`.
- Writing `null` returns to the system default color.
- How the color looks on screen is **not verified in the simulator**.

### Invalid values

Writing a non-`UIColor` value (other than `null`) throws `TypeError`, and the property keeps its previous value; see [Colors](../ui-color.md#type-validation).

## Examples

```js
const seg = new UISegmentedControl(['Day', 'Week']);
seg.selectedSegmentIndex = 0;
seg.selectedSegmentTintColor = UIColor.systemBlueColor;
console.log(seg.selectedSegmentTintColor === UIColor.systemBlueColor);
```

**Result**: logs `true`. The highlight behind the selected segment is blue. **How the color looks is not verified in the simulator.**

## Corresponding iOS API

`UISegmentedControl.selectedSegmentTintColor`.

## See also

- [Colors](../ui-color.md)
