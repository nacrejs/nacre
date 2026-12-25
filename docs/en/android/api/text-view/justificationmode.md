---
type: reference
native: "android.widget.TextView#setJustificationMode"
---

# `TextView`: `justificationMode` property

The **`justificationMode`** property determines whether text on several lines is justified. Justified text has the space between words or characters stretched so that the start and the end of every line touch the two sides of the view's content area.

## Value

One of the strings below:

| Value | Effect |
| --- | --- |
| `'none'` | Not justified; each line sits on one side according to [`textAlignment`](../view/textalignment.md) and [`gravity`](gravity.md) |
| `'interWord'` | Stretches the spaces between words. For text that separates words with spaces, such as English |
| `'interCharacter'` | Stretches the space between characters. For text that doesn't separate words with spaces, such as Chinese and Japanese. Only from Android 15 |

- Readable: yes.
- Writable: yes. It can be written while the view is free.
- Default: `'none'`.
- When the last line of a paragraph is too short, it isn't stretched and is still aligned by `textAlignment`.
- `'interCharacter'` doesn't exist on Android 11 to 14; writing it there is a misspelled name.
- Text on a single line shows no effect.

### Invalid values

Writing a name this system doesn't have: no exception is thrown, the console prints a warning that lists all available names, and the value doesn't change. From Android 15 it is:

```
[Nacre] justificationMode has no value "full"; expected one of: none / interWord / interCharacter, ignored
```

On Android 11 to 14 the warning lists only `none / interWord`.

## Examples

```js
const notice = new TextView();
notice.text = '本页面的行情数据仅供参考，不构成任何投资建议。数据由交易所提供，可能有延迟。';
notice.justificationMode = Build.VERSION.SDK_INT >= 35 ? 'interCharacter' : 'interWord';
console.log(notice.justificationMode);
```

**Result**: From Android 15 the console prints `interCharacter`; on older systems it prints `interWord`. After being put in an activity and laid out on several lines, from Android 15 both ends of every line except the last are aligned.

`'interWord'` stretches only spaces. When a line of Chinese text has no spaces, that line isn't justified on Android 11 to 14.

## Corresponding Android API

`TextView.setJustificationMode(int)` and `getJustificationMode()`. `Layout.JUSTIFICATION_MODE_INTER_WORD` is written `'interWord'`, and likewise for the rest.

## See also

- [`textAlignment`](../view/textalignment.md): which side the text sits on when it isn't justified
- [`breakStrategy`](breakstrategy.md): where lines break
