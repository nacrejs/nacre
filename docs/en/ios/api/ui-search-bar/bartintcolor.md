---
type: reference
native: UISearchBar.barTintColor
---

# `UISearchBar`: `barTintColor` property

The **`barTintColor`** property is the search bar's own background color.

## Value

A [`UIColor`](../ui-color.md) object, or `null`.

- Readable and writable. Accepts only a `UIColor` object or `null` on write; reads back a `UIColor` object or `null`.
- The default is `null`, meaning the system background.
- Writing `null` restores the system background.
- There is no change event: only the app's own code changes it.

### Invalid values

Writing a non-`UIColor` value (other than `null`) throws `TypeError`; see [Colors](../ui-color.md#type-validation).

## Examples

```js
const search = new UISearchBar();
search.barTintColor = UIColor.systemGray6Color;
```

**Effect**: The search bar's background takes the assigned tint color (verified in the simulator).

## Corresponding iOS API

`UISearchBar.barTintColor`.

## See also

- [`tintColor`](tintcolor.md)
- [`searchBarStyle`](searchbarstyle.md)
