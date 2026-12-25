---
type: reference
native: UITextField.allowedWritingToolsResultOptions
---

# `UITextField`: `allowedWritingToolsResultOptions` property

The **`allowedWritingToolsResultOptions`** property decides which kinds of content Writing Tools can write back into the field.

## Value

An array of strings, each one of the following:

| Value | Meaning |
| --- | --- |
| `'plainText'` | Plain text |
| `'richText'` | Styled text |
| `'list'` | Lists |
| `'table'` | Tables |
| `'presentationIntent'` | Text with paragraph structure |

- Readable and writable. Reading it returns an array of names.
- Writing back the value that was read leaves it unchanged.
- There is no change event: only the app's own code changes it.

### Invalid values

When the array contains a name that is not recognized, the whole assignment has no effect and the console prints a warning listing all available values; see [Enums](../enums.md).

## Examples

```js
const field = new UITextField();
field.allowedWritingToolsResultOptions = ['plainText'];
console.log(field.allowedWritingToolsResultOptions.join(','));
```

**Effect**: The console prints `plainText`, and Writing Tools writes back only plain text.

## Corresponding iOS API

`UITextField.allowedWritingToolsResultOptions`. The bitmask is written as an array of names.

## See also

- [`writingToolsBehavior`](writingtoolsbehavior.md)
