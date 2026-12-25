---
type: reference
native: UIToolbar.barTintColor
---

# `UIToolbar`: `barTintColor` property

The **`barTintColor`** property is the toolbar's own background color.

## Value

A [`UIColor`](../ui-color.md) object, or `null`.

- Readable and writable. Accepts only a `UIColor` object or `null` on write; reads back a `UIColor` object or `null`.
- Defaults to `null`, meaning the system background is used.
- Writing `null` restores the system background.
- No change event: only the app's own code changes it.

### Invalid values

Writing a non-`UIColor` value (other than `null`) throws `TypeError`; see [Colors](../ui-color.md#type-validation).

## Examples

```js
const toolbar = new UIToolbar();
toolbar.barTintColor = UIColor.colorWithRed(0.11, { green: 0.11, blue: 0.12, alpha: 1 });
```

**Effect**: the bar's background turns dark gray.

## Corresponding iOS API

`UIToolbar.barTintColor`.

## See also

- [`tintColor`](tintcolor.md): the button color
- [`isTranslucent`](istranslucent.md)
