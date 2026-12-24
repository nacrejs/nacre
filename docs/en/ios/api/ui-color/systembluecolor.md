---
type: reference
native: UIColor.systemBlueColor
---

# `UIColor.systemBlueColor` static property

The **`UIColor.systemBlueColor`** static property is the blue among the system colors. System colors are a set of colors commonly used in iOS interfaces; their values are determined by the system and differ slightly between Light Mode and Dark Mode.


## Value

`UIColor`.

- Read-only. Assigning to it throws `TypeError`.
- Reading it always returns the same object: `UIColor.systemBlueColor === UIColor.systemBlueColor` is `true`.
- Assigning it to a color property such as `UIView.backgroundColor` and reading it back returns the same `UIColor` object (`===`).
- The exact value is not documented.

## Examples

```js
const box = new UIView();
box.backgroundColor = UIColor.systemBlueColor;
console.log(box.backgroundColor === UIColor.systemBlueColor);
```

**Result**: The console prints `true`.

## Corresponding iOS API

`UIColor.systemBlueColor`. In Swift the name is `UIColor.systemBlue`.

## See also

- [Color names you can use](../ui-color.md#color-names-you-can-use)
