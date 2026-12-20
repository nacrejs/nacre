---
type: reference
native: UIColor.brownColor
---

# `UIColor.brownColor` static property

The **`UIColor.brownColor`** static property is a fixed color: `rgb(153, 102, 51)`, brown. Its value doesn't change between Light Mode and Dark Mode.


## Value

`UIColor`.

- Read-only. Assigning to it throws `TypeError`.
- Reading it always returns the same object: `UIColor.brownColor === UIColor.brownColor` is `true`.
- Assigning it to a color property and reading it back returns a `UIColor` object (shared path with other system colors, **not individually verified in the simulator**).
- The value comes from Apple's definition, converted to 0–255 and rounded. This value differs from CSS `brown` (`#a52a2a`).

## Examples

```js
const box = new UIView();
box.backgroundColor = UIColor.brownColor;
console.log(box.backgroundColor === UIColor.brownColor);
```

**Result**: The console prints `true`. The on-screen color is **not verified in the simulator**.

## Corresponding iOS API

`UIColor.brownColor`. In Swift the name is `UIColor.brown`.

## See also

- [Color names you can use](../ui-color.md#color-names-you-can-use)
