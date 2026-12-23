---
type: reference
native: UIToolbar.tintColor
---

# `UIToolbar`: `tintColor` property

The **`tintColor`** property is the color of the text and icons of the buttons on the toolbar.

## Value

A [`UIColor`](../ui-color.md) object.

- Readable and writable. Accepts only a `UIColor` object or `null` on write; reads back a `UIColor` object.
- Always has a value when read. If never set, it's the color inherited from the enclosing view.
- Writing `null` restores the inherited color.
- Applies to all buttons on the toolbar.
- No change event: only the app's own code changes it.

### Invalid values

Writing a non-`UIColor` value (other than `null`) throws `TypeError`; see [Colors](../ui-color.md#type-validation).

## Examples

```js
const toolbar = new UIToolbar();
toolbar.items = [UIBarButtonItem.systemItem('add')];
toolbar.tintColor = UIColor.systemRedColor;
```

**Effect**: the plus turns red. **Not verified in the simulator.**

## Corresponding iOS API

`UIToolbar.tintColor`.

## See also

- [`barTintColor`](bartintcolor.md): the bar's own background color
