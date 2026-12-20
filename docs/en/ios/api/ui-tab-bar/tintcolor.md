---
type: reference
native: UITabBar.tintColor
---

# `UITabBar`: `tintColor` property

The **`tintColor`** property is the color of the selected tab (icon and text).

## Value

A [`UIColor`](../ui-color.md) object (accepts `null` on write).

- Readable and writable. Accepts only a `UIColor` object or `null` on write; reads back a `UIColor` object.
- Defaults to `UIColor.systemBlueColor`.
- Writing `null` restores the default.
- No event fires when it changes: only code changes it.

### Invalid values

Writing a non-`UIColor` value (other than `null`) throws `TypeError`; see [Colors](../ui-color.md#type-validation).

## Examples

```js
const tabs = new UITabBarController();
tabs.tabBar.tintColor = UIColor.systemPinkColor;
console.log(tabs.tabBar.tintColor === UIColor.systemPinkColor);
```

**Result**: The console prints `true`. The selected tab turns pink; **how the color actually looks is not verified in the simulator**.

## Corresponding iOS API

`UITabBar.tintColor` (inherited from `UIView`; here it is provided only on `UITabBar`).

## See also

- [`unselectedItemTintColor`](unselecteditemtintcolor.md)
