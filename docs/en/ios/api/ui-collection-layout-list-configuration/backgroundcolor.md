---
type: reference
native: UICollectionLayoutListConfiguration.backgroundColor
---

# `UICollectionLayoutListConfiguration`: `backgroundColor` property

The **`backgroundColor`** property is the list's background color.

## Value

A [`UIColor`](../ui-color.md) object, or `null`.

- Readable and writable. Accepts only a `UIColor` object or `null` on write; reads back a `UIColor` object or `null`.
- The default is `null`, meaning the background color that comes with the appearance is used.
- Writing `null` goes back to the default (measured).
- The configuration is copied into the layout the moment it is handed to `layoutWithListConfiguration()`. Changing it afterward does not change lists already created.

### Invalid values

Writing a non-`UIColor` value (other than `null`) throws `TypeError`; see [Colors](../ui-color.md#type-validation).

## Examples

```js
const config = new UICollectionLayoutListConfiguration('insetGrouped');
config.backgroundColor = UIColor.systemBackgroundColor;
console.log(config.backgroundColor === UIColor.systemBackgroundColor);
```

**Effect**: The console prints `true`. A list created with this configuration has the view controller's background color.

## Corresponding iOS API

`UICollectionLayoutListConfiguration.backgroundColor`.

## See also

- [Colors](../ui-color.md)
