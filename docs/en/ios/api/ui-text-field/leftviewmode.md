---
type: reference
native: UITextField.leftViewMode
---

# `UITextField`: `leftViewMode` property

The **`leftViewMode`** property decides when [`leftView`](leftview.md) is shown.

## Value

A string, one of these four:

| Value | When it is shown |
| --- | --- |
| `'never'` | Never |
| `'whileEditing'` | While editing |
| `'unlessEditing'` | While not editing |
| `'always'` | Always |

- Readable and writable.
- A written value reads back.
- It takes the same values as [`clearButtonMode`](clearbuttonmode.md).
- There is no change event: only the app's own code changes it.

### Invalid values

Writing a value not in the table does not throw: the console prints a warning listing all available values, and the property keeps its previous value.

```
[Nacre] leftViewMode has no value "x"; expected one of: …, ignored
```

## Examples

```js
const field = new UITextField();
field.leftView = new UIView();
field.leftViewMode = 'whileEditing';
console.log(field.leftViewMode);
```

**Result**: The console prints `whileEditing`, and the view is shown at the left end of the field while editing.

## Corresponding iOS API

`UITextField.leftViewMode`. `UITextFieldViewModeAlways` is written `'always'`, and likewise for the rest.

## See also

- [`leftView`](leftview.md)
