---
type: reference
native: UIColor.clearColor
---

# `UIColor.clearColor` static property

The **`UIColor.clearColor`** static property is a fixed color: fully transparent. Its value doesn't change between Light Mode and Dark Mode.


## Value

`UIColor`.

- Read-only. Assigning to it throws `TypeError`.
- Reading it always returns the same object: `UIColor.clearColor === UIColor.clearColor` is `true`.
- Assigning it to a color property and reading it back returns a `UIColor` object (shared path with other system colors, **not individually verified in the simulator**).
- The value comes from Apple's definition, converted to 0–255 and rounded.

## Examples

```js
const box = new UIView();
box.backgroundColor = UIColor.clearColor;
console.log(box.backgroundColor === UIColor.clearColor);
```

**Result**: The console prints `true`. The on-screen color is **not verified in the simulator**.

## Corresponding iOS API

`UIColor.clearColor`. In Swift the name is `UIColor.clear`.

## See also

- [Color names you can use](../ui-color.md#color-names-you-can-use)
