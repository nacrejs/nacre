---
type: reference
native: UITextView.allowedWritingToolsResultOptions
---

# `UITextView`: `allowedWritingToolsResultOptions` property

The **`allowedWritingToolsResultOptions`** property determines which kinds of content Writing Tools can write back into the text view.

## Value

An array of strings, each one of the following:

| Value | Meaning |
| --- | --- |
| `'plainText'` | Plain text |
| `'richText'` | Styled text |
| `'list'` | Lists |
| `'table'` | Tables |
| `'presentationIntent'` | Text with paragraph structure |

- Readable and writable. Reading returns an array of names.
- The default value and the behavior of each option follow Apple's documentation.
- There is no change event: only the app's own code changes it.

### Invalid values

If the array contains a name that isn't recognized, the whole assignment has no effect, and the console logs a warning listing all valid values. See [Enums](../enums.md).

## Examples

```js
const input = new UITextView();
input.allowedWritingToolsResultOptions = ['plainText', 'list'];
console.log(input.allowedWritingToolsResultOptions.join(','));
```

**Effect**: the console logs `plainText,list`.

## Corresponding iOS API

`UITextView.allowedWritingToolsResultOptions`. The bitmask is written as an array of names.

## See also

- [`writingToolsBehavior`](writingtoolsbehavior.md)
