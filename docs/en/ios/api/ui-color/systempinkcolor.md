---
type: reference
native: UIColor.systemPinkColor
---

# `UIColor.systemPinkColor` static property

The **`UIColor.systemPinkColor`** static property is the pink among the system colors. System colors are a set of colors commonly used in iOS interfaces; their values are determined by the system and differ slightly between Light Mode and Dark Mode.


## Value

`UIColor`.

- Read-only. Assigning to it throws `TypeError`.
- Reading it always returns the same object: `UIColor.systemPinkColor === UIColor.systemPinkColor` is `true`.
- Assigning it to a color property such as `UIView.backgroundColor` and reading it back returns the same `UIColor` object (`===`).
- The exact value is not documented.

## Examples

```js
const box = new UIView();
box.backgroundColor = UIColor.systemPinkColor;
console.log(box.backgroundColor === UIColor.systemPinkColor);
```

**Result**: The console prints `true`.

## Corresponding iOS API

`UIColor.systemPinkColor`. In Swift the name is `UIColor.systemPink`.

## See also

- [Color names you can use](../ui-color.md#color-names-you-can-use)
