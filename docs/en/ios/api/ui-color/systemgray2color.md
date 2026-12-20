---
type: reference
native: UIColor.systemGray2Color
---

# `UIColor.systemGray2Color` static property

The **`UIColor.systemGray2Color`** static property is the level-2 gray among the system colors. From `systemGray2` to `systemGray6` the grays get closer to the background: lighter and lighter in Light Mode, darker and darker in Dark Mode.


## Value

`UIColor`.

- Read-only. Assigning to it throws `TypeError`.
- Reading it always returns the same object: `UIColor.systemGray2Color === UIColor.systemGray2Color` is `true`.
- Assigning it to a color property such as `UIView.backgroundColor` and reading it back returns the same `UIColor` object (`===`).
- The exact value has not been measured.

## Examples

```js
const box = new UIView();
box.backgroundColor = UIColor.systemGray2Color;
console.log(box.backgroundColor === UIColor.systemGray2Color);
```

**Result**: The console prints `true`. The on-screen color is **not verified in the simulator**.

## Corresponding iOS API

`UIColor.systemGray2Color`. In Swift the name is `UIColor.systemGray2`.

## See also

- [Color names you can use](../ui-color.md#color-names-you-can-use)
