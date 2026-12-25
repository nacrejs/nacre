---
type: reference
native: UIColor.labelColor
---

# `UIColor.labelColor` static property

The **`UIColor.labelColor`** static property is a semantic color: the color of body text. Black (`#000000`) in Light Mode and white (`#ffffff`) in Dark Mode; both values were measured. Semantic colors are named by purpose; their values are determined by the system and change with Light Mode, Dark Mode, and the Increase Contrast setting.


## Value

`UIColor`.

- Read-only. Assigning to it throws `TypeError`.
- Reading it always returns the same object: `UIColor.labelColor === UIColor.labelColor` is `true`.
- Assigning it to a color property such as `UIView.backgroundColor` and reading it back returns the same `UIColor` object (`===`).
- The value is determined by the system.

## Examples

```js
const box = new UIView();
box.backgroundColor = UIColor.labelColor;
console.log(box.backgroundColor === UIColor.labelColor);
```

**Result**: The console prints `true`.

## Corresponding iOS API

`UIColor.labelColor`. In Swift the name is `UIColor.label`.

## See also

- [Color names you can use](../ui-color.md#color-names-you-can-use)
