---
type: reference
native: UIColor.lightGrayColor
---

# `UIColor.lightGrayColor` static property

The **`UIColor.lightGrayColor`** static property is a fixed color: `rgb(170, 170, 170)`, light gray. Its value doesn't change between Light Mode and Dark Mode.


## Value

`UIColor`.

- Read-only. Assigning to it throws `TypeError`.
- Reading it always returns the same object: `UIColor.lightGrayColor === UIColor.lightGrayColor` is `true`.
- Assigning it to a color property and reading it back returns a `UIColor` object (shared path with other system colors, **not individually verified in the simulator**).
- The value comes from Apple's definition, converted to 0–255 and rounded. This value differs from CSS `lightgray` (`#d3d3d3`).

## Examples

```js
const box = new UIView();
box.backgroundColor = UIColor.lightGrayColor;
console.log(box.backgroundColor === UIColor.lightGrayColor);
```

**Result**: The console prints `true`. The on-screen color is **not verified in the simulator**.

## Corresponding iOS API

`UIColor.lightGrayColor`. In Swift the name is `UIColor.lightGray`.

## See also

- [Color names you can use](../ui-color.md#color-names-you-can-use)
