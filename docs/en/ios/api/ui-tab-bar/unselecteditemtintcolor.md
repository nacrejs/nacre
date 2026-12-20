---
type: reference
native: UITabBar.unselectedItemTintColor
---

# `UITabBar`: `unselectedItemTintColor` property

The **`unselectedItemTintColor`** property is the color of the unselected tabs.

## Value

A [`UIColor`](../ui-color.md) object, or `null`.

- Readable and writable. Accepts only a `UIColor` object or `null` on write; reads back a `UIColor` object or `null`.
- Defaults to `null`: the system's default gray.
- No event fires when it changes: only code changes it.

### Invalid values

Writing a non-`UIColor` value (other than `null`) throws `TypeError`; see [Colors](../ui-color.md#type-validation).

## Examples

```js
const tabs = new UITabBarController();
tabs.tabBar.unselectedItemTintColor = UIColor.systemGrayColor;
console.log(tabs.tabBar.unselectedItemTintColor === UIColor.systemGrayColor);
```

**Result**: The console prints `true`. The unselected tabs turn gray; **how the color actually looks is not verified in the simulator**.

## Corresponding iOS API

`UITabBar.unselectedItemTintColor`.

## See also

- [`tintColor`](tintcolor.md)
