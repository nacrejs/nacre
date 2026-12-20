---
type: reference
native: UIColor.systemBackgroundColor
---

# `UIColor.systemBackgroundColor` static property

The **`UIColor.systemBackgroundColor`** static property is a semantic color: the page background. White in Light Mode and black in Dark Mode (from Apple's definition). Semantic colors are named by purpose; their values are determined by the system and change with Light Mode, Dark Mode, and the Increase Contrast setting.


## Value

`UIColor`.

- Read-only. Assigning to it throws `TypeError`.
- Reading it always returns the same object: `UIColor.systemBackgroundColor === UIColor.systemBackgroundColor` is `true`.
- Assigning it to a color property and reading it back returns a `UIColor` object (shared path with other system colors, **not individually verified in the simulator**).
- The value is determined by the system.

## Examples

```js
const box = new UIView();
box.backgroundColor = UIColor.systemBackgroundColor;
console.log(box.backgroundColor === UIColor.systemBackgroundColor);
```

**Result**: The console prints `true`. The on-screen color is **not verified in the simulator**.

## Corresponding iOS API

`UIColor.systemBackgroundColor`. In Swift the name is `UIColor.systemBackground`.

## See also

- [Color names you can use](../ui-color.md#color-names-you-can-use)
