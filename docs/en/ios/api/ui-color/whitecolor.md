---
type: reference
native: UIColor.whiteColor
---

# `UIColor.whiteColor` static property

The **`UIColor.whiteColor`** static property is a fixed color: `rgb(255, 255, 255)`, white. Its value doesn't change between Light Mode and Dark Mode.


## Value

`UIColor`.

- Read-only. Assigning to it throws `TypeError`.
- Reading it always returns the same object: `UIColor.whiteColor === UIColor.whiteColor` is `true`.
- Assigning it to a color property such as `UIView.backgroundColor` and reading it back returns the same `UIColor` object (`===`).
- The value comes from Apple's definition, converted to 0–255 and rounded.

## Examples

```js
const box = new UIView();
box.backgroundColor = UIColor.whiteColor;
console.log(box.backgroundColor === UIColor.whiteColor);
```

**Result**: The console prints `true`.

## Corresponding iOS API

`UIColor.whiteColor`. In Swift the name is `UIColor.white`.

## See also

- [Color names you can use](../ui-color.md#color-names-you-can-use)
