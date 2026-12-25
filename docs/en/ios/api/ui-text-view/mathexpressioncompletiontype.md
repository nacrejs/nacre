---
type: reference
native: UITextView.mathExpressionCompletionType
---

# `UITextView`: `mathExpressionCompletionType` property

The **`mathExpressionCompletionType`** property determines whether a result is offered automatically when the user types a math expression followed by an equals sign.

## Value

A string, one of these three:

| Value | Effect |
| --- | --- |
| `'default'` | The system decides |
| `'no'` | Not offered |
| `'yes'` | The result is offered automatically |

- Readable and writable.
- There is no change event: only the app's own code changes it.

### Invalid values

Writing a value that isn't in the table doesn't throw: the console logs a warning listing all valid values, and the property keeps its previous value.

```
[Nacre] mathExpressionCompletionType has no value "x"; expected one of: …, ignored
```

## Examples

```js
const input = new UITextView();
input.mathExpressionCompletionType = 'no';
console.log(input.mathExpressionCompletionType);
```

**Effect**: the console logs `no`. No result is offered.

## Corresponding iOS API

`UITextView.mathExpressionCompletionType`. Values drop the type prefix and lowercase the first letter: `…TypeNo` is written `'no'`.

## See also

- [The property of the same name on `UITextField`](../ui-text-field/mathexpressioncompletiontype.md)
