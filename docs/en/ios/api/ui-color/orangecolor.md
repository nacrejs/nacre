---
type: reference
native: UIColor.orangeColor
---

# `UIColor.orangeColor` static property

The **`UIColor.orangeColor`** static property is a fixed color: `rgb(255, 128, 0)`, orange. Its value doesn't change between Light Mode and Dark Mode.


## Value

`UIColor`.

- Read-only. Assigning to it throws `TypeError`.
- Reading it always returns the same object: `UIColor.orangeColor === UIColor.orangeColor` is `true`.
- Assigning it to a color property and reading it back returns a `UIColor` object (shared path with other system colors, **not individually verified in the simulator**).
- The value comes from Apple's definition, converted to 0–255 and rounded. This value differs from CSS `orange` (`#ffa500`).

## Examples

```js
const box = new UIView();
box.backgroundColor = UIColor.orangeColor;
console.log(box.backgroundColor === UIColor.orangeColor);
```

**Result**: The console prints `true`. The on-screen color is **not verified in the simulator**.

## Corresponding iOS API

`UIColor.orangeColor`. In Swift the name is `UIColor.orange`.

## See also

- [Color names you can use](../ui-color.md#color-names-you-can-use)
