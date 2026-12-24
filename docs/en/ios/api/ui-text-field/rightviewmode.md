---
type: reference
native: UITextField.rightViewMode
---

# `UITextField`: `rightViewMode` property

The **`rightViewMode`** property decides when [`rightView`](rightview.md) is shown.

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
- The default is `'never'`; visibility switching during real user editing is **not verified in the simulator**.
- It takes the same values as [`clearButtonMode`](clearbuttonmode.md).
- There is no change event: only the app's own code changes it.

### Invalid values

Writing a value not in the table does not throw: the console prints a warning listing all available values, and the property keeps its previous value.

```
[Nacre] rightViewMode has no value "x"; expected one of: …, ignored
```

## Examples

```js
const field = new UITextField();
field.rightView = new UIView();
field.rightViewMode = 'whileEditing';
console.log(field.rightViewMode);
```

**Result**: The console prints `whileEditing`. That the view is shown at the right end of the field while editing is **not verified in the simulator**.

## Corresponding iOS API

`UITextField.rightViewMode`. `UITextFieldViewModeAlways` is written `'always'`, and likewise for the rest.

## See also

- [`rightView`](rightview.md)
