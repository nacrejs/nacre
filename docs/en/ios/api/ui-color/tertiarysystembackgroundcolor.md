---
type: reference
native: UIColor.tertiarySystemBackgroundColor
---

# `UIColor.tertiarySystemBackgroundColor` static property

The **`UIColor.tertiarySystemBackgroundColor`** static property is a semantic color: the background for content placed on the second layer. Semantic colors are named by purpose; their values are determined by the system and change with Light Mode, Dark Mode, and the Increase Contrast setting.


## Value

`UIColor`.

- Read-only. Assigning to it throws `TypeError`.
- Reading it always returns the same object: `UIColor.tertiarySystemBackgroundColor === UIColor.tertiarySystemBackgroundColor` is `true`.
- Assigning it to a color property and reading it back returns a `UIColor` object (shared path with other system colors, **not individually verified in the simulator**).
- The exact value has not been measured.

## Examples

```js
const box = new UIView();
box.backgroundColor = UIColor.tertiarySystemBackgroundColor;
console.log(box.backgroundColor === UIColor.tertiarySystemBackgroundColor);
```

**Result**: The console prints `true`. The on-screen color is **not verified in the simulator**.

## Corresponding iOS API

`UIColor.tertiarySystemBackgroundColor`. In Swift the name is `UIColor.tertiarySystemBackground`.

## See also

- [Color names you can use](../ui-color.md#color-names-you-can-use)
