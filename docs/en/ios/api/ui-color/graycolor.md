---
type: reference
native: UIColor.grayColor
---

# `UIColor.grayColor` static property

The **`UIColor.grayColor`** static property is a fixed color: `rgb(128, 128, 128)`, gray. Its value doesn't change between Light Mode and Dark Mode.


## Value

`UIColor`.

- Read-only. Assigning to it throws `TypeError`.
- Reading it always returns the same object: `UIColor.grayColor === UIColor.grayColor` is `true`.
- Assigning it to a color property and reading it back returns a `UIColor` object (shared path with other system colors, **not individually verified in the simulator**).
- The value comes from Apple's definition, converted to 0–255 and rounded.

## Examples

```js
const box = new UIView();
box.backgroundColor = UIColor.grayColor;
console.log(box.backgroundColor === UIColor.grayColor);
```

**Result**: The console prints `true`. The on-screen color is **not verified in the simulator**.

## Corresponding iOS API

`UIColor.grayColor`. In Swift the name is `UIColor.gray`.

## See also

- [Color names you can use](../ui-color.md#color-names-you-can-use)
