---
type: reference
native: UISearchBar.tintColor
---

# `UISearchBar`: `tintColor` property

The **`tintColor`** property is the color of the cursor and buttons in the search bar.

## Value

A [`UIColor`](../ui-color.md) object.

- Readable and writable. Accepts only a `UIColor` object or `null` on write; reads back a `UIColor` object.
- Reading it always returns a value. If it was never set, it is the color inherited from the enclosing views.
- Writing `null` restores the inherited color.
- There is no change event: only the app's own code changes it.

### Invalid values

Writing a non-`UIColor` value (other than `null`) throws `TypeError`; see [Colors](../ui-color.md#type-validation).

## Examples

```js
const search = new UISearchBar();
search.tintColor = UIColor.systemOrangeColor;
```

**Effect**: The cursor and the cancel button turn orange. **Not verified in the simulator.**

## Corresponding iOS API

`UISearchBar.tintColor`.

## See also

- [`barTintColor`](bartintcolor.md)
