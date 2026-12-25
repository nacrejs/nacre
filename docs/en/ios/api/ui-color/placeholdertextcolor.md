---
type: reference
native: UIColor.placeholderTextColor
---

# `UIColor.placeholderTextColor` static property

The **`UIColor.placeholderTextColor`** static property is a semantic color: the color of placeholder text in text fields. Semantic colors are named by purpose; their values are determined by the system and change with Light Mode, Dark Mode, and the Increase Contrast setting.


## Value

`UIColor`.

- Read-only. Assigning to it throws `TypeError`.
- Reading it always returns the same object: `UIColor.placeholderTextColor === UIColor.placeholderTextColor` is `true`.
- Assigning it to a color property such as `UIView.backgroundColor` and reading it back returns the same `UIColor` object (`===`).
- The exact value has not been measured.

## Examples

```js
const box = new UIView();
box.backgroundColor = UIColor.placeholderTextColor;
console.log(box.backgroundColor === UIColor.placeholderTextColor);
```

**Result**: The console prints `true`.

## Corresponding iOS API

`UIColor.placeholderTextColor`. In Swift the name is `UIColor.placeholderText`.

## See also

- [Color names you can use](../ui-color.md#color-names-you-can-use)
