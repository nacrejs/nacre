---
type: reference
native: UIColor.darkGrayColor
---

# `UIColor.darkGrayColor` static property

The **`UIColor.darkGrayColor`** static property is a fixed color: `rgb(85, 85, 85)`, dark gray. Its value doesn't change between Light Mode and Dark Mode.


## Value

`UIColor`.

- Read-only. Assigning to it throws `TypeError`.
- Reading it always returns the same object: `UIColor.darkGrayColor === UIColor.darkGrayColor` is `true`.
- Assigning it to a color property and reading it back returns a `UIColor` object (shared path with other system colors, **not individually verified in the simulator**).
- The value comes from Apple's definition, converted to 0–255 and rounded. This value differs from CSS `darkgray` (`#a9a9a9`).

## Examples

```js
const box = new UIView();
box.backgroundColor = UIColor.darkGrayColor;
console.log(box.backgroundColor === UIColor.darkGrayColor);
```

**Result**: The console prints `true`. The on-screen color is **not verified in the simulator**.

## Corresponding iOS API

`UIColor.darkGrayColor`. In Swift the name is `UIColor.darkGray`.

## See also

- [Color names you can use](../ui-color.md#color-names-you-can-use)
