---
type: reference
native: UIColor.secondarySystemBackgroundColor
---

# `UIColor.secondarySystemBackgroundColor` static property

The **`UIColor.secondarySystemBackgroundColor`** static property is a semantic color: the background for a layer of content placed on the page background. Semantic colors are named by purpose; their values are determined by the system and change with Light Mode, Dark Mode, and the Increase Contrast setting.


## Value

`UIColor`.

- Read-only. Assigning to it throws `TypeError`.
- Reading it always returns the same object: `UIColor.secondarySystemBackgroundColor === UIColor.secondarySystemBackgroundColor` is `true`.
- Assigning it to a color property and reading it back returns a `UIColor` object (shared path with other system colors, **not individually verified in the simulator**).
- The exact value has not been measured.

## Examples

```js
const box = new UIView();
box.backgroundColor = UIColor.secondarySystemBackgroundColor;
console.log(box.backgroundColor === UIColor.secondarySystemBackgroundColor);
```

**Result**: The console prints `true`. The on-screen color is **not verified in the simulator**.

## Corresponding iOS API

`UIColor.secondarySystemBackgroundColor`. In Swift the name is `UIColor.secondarySystemBackground`.

## See also

- [Color names you can use](../ui-color.md#color-names-you-can-use)
