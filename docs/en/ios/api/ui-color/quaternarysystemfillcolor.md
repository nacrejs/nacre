---
type: reference
native: UIColor.quaternarySystemFillColor
---

# `UIColor.quaternarySystemFillColor` static property

The **`UIColor.quaternarySystemFillColor`** static property is a semantic color: a fill color for large areas that contain complex content. Translucent. Semantic colors are named by purpose; their values are determined by the system and change with Light Mode, Dark Mode, and the Increase Contrast setting.


## Value

`UIColor`.

- Read-only. Assigning to it throws `TypeError`.
- Reading it always returns the same object: `UIColor.quaternarySystemFillColor === UIColor.quaternarySystemFillColor` is `true`.
- Assigning it to a color property such as `UIView.backgroundColor` and reading it back returns the same `UIColor` object (`===`).
- The exact value has not been measured.

## Examples

```js
const box = new UIView();
box.backgroundColor = UIColor.quaternarySystemFillColor;
console.log(box.backgroundColor === UIColor.quaternarySystemFillColor);
```

**Result**: The console prints `true`. The on-screen color is **not verified in the simulator**.

## Corresponding iOS API

`UIColor.quaternarySystemFillColor`. In Swift the name is `UIColor.quaternarySystemFill`.

## See also

- [Color names you can use](../ui-color.md#color-names-you-can-use)
