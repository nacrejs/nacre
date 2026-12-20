---
type: reference
native: UIColor.systemYellowColor
---

# `UIColor.systemYellowColor` static property

The **`UIColor.systemYellowColor`** static property is the yellow among the system colors. System colors are a set of colors commonly used in iOS interfaces; their values are determined by the system and differ slightly between Light Mode and Dark Mode.


## Value

`UIColor`.

- Read-only. Assigning to it throws `TypeError`.
- Reading it always returns the same object: `UIColor.systemYellowColor === UIColor.systemYellowColor` is `true`.
- Assigning it to a color property and reading it back returns a `UIColor` object (shared path with other system colors, **not individually verified in the simulator**).
- The exact value is not documented.

## Examples

```js
const box = new UIView();
box.backgroundColor = UIColor.systemYellowColor;
console.log(box.backgroundColor === UIColor.systemYellowColor);
```

**Result**: The console prints `true`. The on-screen color is **not verified in the simulator**.

## Corresponding iOS API

`UIColor.systemYellowColor`. In Swift the name is `UIColor.systemYellow`.

## See also

- [Color names you can use](../ui-color.md#color-names-you-can-use)
