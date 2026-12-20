---
type: reference
native: UIColor.tertiarySystemFillColor
---

# `UIColor.tertiarySystemFillColor` static property

The **`UIColor.tertiarySystemFillColor`** static property is a semantic color: a fill color for large shapes, such as input fields, search fields, and buttons. Translucent. Semantic colors are named by purpose; their values are determined by the system and change with Light Mode, Dark Mode, and the Increase Contrast setting.


## Value

`UIColor`.

- Read-only. Assigning to it throws `TypeError`.
- Reading it always returns the same object: `UIColor.tertiarySystemFillColor === UIColor.tertiarySystemFillColor` is `true`.
- Assigning it to a color property such as `UIView.backgroundColor` and reading it back returns the same `UIColor` object (`===`).
- The exact value has not been measured.

## Examples

```js
const box = new UIView();
box.backgroundColor = UIColor.tertiarySystemFillColor;
console.log(box.backgroundColor === UIColor.tertiarySystemFillColor);
```

**Result**: The console prints `true`. The on-screen color is **not verified in the simulator**.

## Corresponding iOS API

`UIColor.tertiarySystemFillColor`. In Swift the name is `UIColor.tertiarySystemFill`.

## See also

- [Color names you can use](../ui-color.md#color-names-you-can-use)
