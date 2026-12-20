---
type: reference
native: UITabBarItem.badgeColor
---

# `UITabBarItem`: `badgeColor` property

The **`badgeColor`** property is the badge's background color.

## Value

A [`UIColor`](../ui-color.md) object, or `null`.

- Readable and writable. Accepts only a `UIColor` object or `null` on write; reads back a `UIColor` object or `null`.
- The default is `null`: the system's default red.
- No event fires when it changes: only code changes it.

### Invalid values

Writing a non-`UIColor` value (other than `null`) throws `TypeError`; see [Colors](../ui-color.md#type-validation).

## Examples

```js
const item = new UITabBarItem({ title: 'Messages', badgeValue: '5' });
item.badgeColor = UIColor.systemIndigoColor;
console.log(item.badgeColor === UIColor.systemIndigoColor);
```

**Result**: The console prints `true`. The badge's background becomes indigo; **how it looks is not verified in the simulator**.

## Corresponding iOS API

`UITabBarItem.badgeColor`.

## See also

- [`badgeValue`](badgevalue.md)
- [Colors](../ui-color.md)
