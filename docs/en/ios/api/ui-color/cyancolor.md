---
type: reference
native: UIColor.cyanColor
---

# `UIColor.cyanColor` static property

The **`UIColor.cyanColor`** static property is a fixed color: `rgb(0, 255, 255)`, cyan. Its value doesn't change between Light Mode and Dark Mode.


## Value

`UIColor`.

- Read-only. Assigning to it throws `TypeError`.
- Reading it always returns the same object: `UIColor.cyanColor === UIColor.cyanColor` is `true`.
- Assigning it to a color property and reading it back returns a `UIColor` object (shared path with other system colors, **not individually verified in the simulator**).
- The value comes from Apple's definition, converted to 0–255 and rounded.

## Examples

```js
const box = new UIView();
box.backgroundColor = UIColor.cyanColor;
console.log(box.backgroundColor === UIColor.cyanColor);
```

**Result**: The console prints `true`. The on-screen color is **not verified in the simulator**.

## Corresponding iOS API

`UIColor.cyanColor`. In Swift the name is `UIColor.cyan`.

## See also

- [Color names you can use](../ui-color.md#color-names-you-can-use)
