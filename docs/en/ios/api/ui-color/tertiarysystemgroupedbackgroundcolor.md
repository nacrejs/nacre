---
type: reference
native: UIColor.tertiarySystemGroupedBackgroundColor
---

# `UIColor.tertiarySystemGroupedBackgroundColor` static property

The **`UIColor.tertiarySystemGroupedBackgroundColor`** static property is a semantic color: the background for content placed one more layer inside a group. Semantic colors are named by purpose; their values are determined by the system and change with Light Mode, Dark Mode, and the Increase Contrast setting.


## Value

`UIColor`.

- Read-only. Assigning to it throws `TypeError`.
- Reading it always returns the same object: `UIColor.tertiarySystemGroupedBackgroundColor === UIColor.tertiarySystemGroupedBackgroundColor` is `true`.
- Assigning it to a color property such as `UIView.backgroundColor` and reading it back returns the same `UIColor` object (`===`).
- The exact value has not been measured.

## Examples

```js
const box = new UIView();
box.backgroundColor = UIColor.tertiarySystemGroupedBackgroundColor;
console.log(box.backgroundColor === UIColor.tertiarySystemGroupedBackgroundColor);
```

**Result**: The console prints `true`. The on-screen color is **not verified in the simulator**.

## Corresponding iOS API

`UIColor.tertiarySystemGroupedBackgroundColor`. In Swift the name is `UIColor.tertiarySystemGroupedBackground`.

## See also

- [Color names you can use](../ui-color.md#color-names-you-can-use)
