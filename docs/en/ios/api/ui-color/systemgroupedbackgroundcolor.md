---
type: reference
native: UIColor.systemGroupedBackgroundColor
---

# `UIColor.systemGroupedBackgroundColor` static property

The **`UIColor.systemGroupedBackgroundColor`** static property is a semantic color: the page background in a grouped style: one background for the page with groups placed on it, like the system Settings app. Semantic colors are named by purpose; their values are determined by the system and change with Light Mode, Dark Mode, and the Increase Contrast setting.


## Value

`UIColor`.

- Read-only. Assigning to it throws `TypeError`.
- Reading it always returns the same object: `UIColor.systemGroupedBackgroundColor === UIColor.systemGroupedBackgroundColor` is `true`.
- Assigning it to a color property such as `UIView.backgroundColor` and reading it back returns the same `UIColor` object (`===`).
- The exact value has not been measured.

## Examples

```js
const box = new UIView();
box.backgroundColor = UIColor.systemGroupedBackgroundColor;
console.log(box.backgroundColor === UIColor.systemGroupedBackgroundColor);
```

**Result**: The console prints `true`. The on-screen color is **not verified in the simulator**.

## Corresponding iOS API

`UIColor.systemGroupedBackgroundColor`. In Swift the name is `UIColor.systemGroupedBackground`.

## See also

- [Color names you can use](../ui-color.md#color-names-you-can-use)
