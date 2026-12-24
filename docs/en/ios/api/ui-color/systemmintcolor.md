---
type: reference
native: UIColor.systemMintColor
---

# `UIColor.systemMintColor` static property

The **`UIColor.systemMintColor`** static property is the mint among the system colors. System colors are a set of colors commonly used in iOS interfaces; their values are determined by the system and differ slightly between Light Mode and Dark Mode.


## Value

`UIColor`.

- Read-only. Assigning to it throws `TypeError`.
- Reading it always returns the same object: `UIColor.systemMintColor === UIColor.systemMintColor` is `true`.
- Assigning it to a color property such as `UIView.backgroundColor` and reading it back returns the same `UIColor` object (`===`).
- The exact value is not documented.

## Examples

```js
const box = new UIView();
box.backgroundColor = UIColor.systemMintColor;
console.log(box.backgroundColor === UIColor.systemMintColor);
```

**Result**: The console prints `true`.

## Corresponding iOS API

`UIColor.systemMintColor`. In Swift the name is `UIColor.systemMint`.

## See also

- [Color names you can use](../ui-color.md#color-names-you-can-use)
