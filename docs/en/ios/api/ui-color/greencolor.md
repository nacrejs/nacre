---
type: reference
native: UIColor.greenColor
---

# `UIColor.greenColor` static property

The **`UIColor.greenColor`** static property is a fixed color: `rgb(0, 255, 0)`, green. Its value doesn't change between Light Mode and Dark Mode.


## Value

`UIColor`.

- Read-only. Assigning to it throws `TypeError`.
- Reading it always returns the same object: `UIColor.greenColor === UIColor.greenColor` is `true`.
- Assigning it to a color property such as `UIView.backgroundColor` and reading it back returns the same `UIColor` object (`===`).
- The value comes from Apple's definition, converted to 0–255 and rounded. This value differs from CSS `green` (`#008000`), and equals CSS `lime`.

## Examples

```js
const box = new UIView();
box.backgroundColor = UIColor.greenColor;
console.log(box.backgroundColor === UIColor.greenColor);
```

**Result**: The console prints `true`.

## Corresponding iOS API

`UIColor.greenColor`. In Swift the name is `UIColor.green`.

## See also

- [Color names you can use](../ui-color.md#color-names-you-can-use)
