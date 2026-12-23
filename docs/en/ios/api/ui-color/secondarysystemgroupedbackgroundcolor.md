---
type: reference
native: UIColor.secondarySystemGroupedBackgroundColor
---

# `UIColor.secondarySystemGroupedBackgroundColor` static property

The **`UIColor.secondarySystemGroupedBackgroundColor`** static property is a semantic color: the background of the groups placed on a grouped-style page background. Semantic colors are named by purpose; their values are determined by the system and change with Light Mode, Dark Mode, and the Increase Contrast setting.


## Value

`UIColor`.

- Read-only. Assigning to it throws `TypeError`.
- Reading it always returns the same object: `UIColor.secondarySystemGroupedBackgroundColor === UIColor.secondarySystemGroupedBackgroundColor` is `true`.
- Assigning it to a color property such as `UIView.backgroundColor` and reading it back returns the same `UIColor` object (`===`).
- The exact value has not been measured.

## Examples

```js
const box = new UIView();
box.backgroundColor = UIColor.secondarySystemGroupedBackgroundColor;
console.log(box.backgroundColor === UIColor.secondarySystemGroupedBackgroundColor);
```

**Result**: The console prints `true`. The on-screen color is **not verified in the simulator**.

## Corresponding iOS API

`UIColor.secondarySystemGroupedBackgroundColor`. In Swift the name is `UIColor.secondarySystemGroupedBackground`.

## See also

- [Color names you can use](../ui-color.md#color-names-you-can-use)
