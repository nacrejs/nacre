---
type: reference
native: UIColorWell.selectedColor
---

# `UIColorWell`: `selectedColor` property

The **`selectedColor`** property is the color well's selected color. Both the control and the color picker panel show this color.

## Value

A [`UIColor`](../ui-color.md) object, or `null`.

- Readable and writable.
- Defaults to `null`: no selected color.
- Accepts only a `UIColor` object or `null` on write; reads back a `UIColor` object or `null`.
- Writing `null` removes the selected color and reads back `null`.
- The written color appears as the current color in the opened color picker panel (inspected in the simulator).
- Writing this property in code doesn't fire [`change`](../ui-control/change-event.md).
- After the user picks a color in the panel, this property becomes the user's picked `UIColor` object and `change` fires. **Not verified in the simulator.**

### Invalid values

Writing a non-`UIColor` value (other than `null`) throws `TypeError`; see [Colors](../ui-color.md#type-validation).

## Examples

```js
const well = new UIColorWell();
well.selectedColor = UIColor.systemOrangeColor;
console.log(well.selectedColor === UIColor.systemOrangeColor);
well.addEventListener('change', () => {
  console.log('User picked', well.selectedColor);
});
```

**Result**: first prints `true`. After the user picks a color in the panel, prints `User picked` and the `UIColor` object; **not verified in the simulator**.

## Corresponding iOS API

`UIColorWell.selectedColor`.

## See also

- [The `change` event](../ui-control/change-event.md)
- [Colors](../ui-color.md): available colors and type validation
