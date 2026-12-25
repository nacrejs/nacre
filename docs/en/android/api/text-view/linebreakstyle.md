---
type: reference
native: "android.widget.TextView#setLineBreakStyle"
---

# `TextView`: `lineBreakStyle` property

The **`lineBreakStyle`** property determines how strict the rules followed when breaking lines are. These rules govern which characters may start a line, and they differ mainly in Chinese and Japanese: for example, whether the small kana `っ` and `ゃ` or the long vowel mark `ー` may appear at the start of a line. The stricter the rules, the fewer places a line can break.

> **Note**: This property exists only from Android 13. On Android 11 and 12 views don't have it: `'lineBreakStyle' in label` is `false`, and assigning to it doesn't throw and has no effect. Check before using it.

## Value

One of the strings below:

| Value | Effect |
| --- | --- |
| `'none'` | These rules aren't used |
| `'loose'` | The least restrictive rules, with the most places to break. Suited to very short lines |
| `'normal'` | The most common rules |
| `'strict'` | The strictest rules |
| `'noBreak'` | No automatic line breaks. When a line really doesn't fit, it still breaks between two characters so the text isn't cut off. Only from Android 15 |
| `'auto'` | Picks the rules by the text's language ([`textLocales`](textlocales.md)). On Android 15 it is the same as `'strict'` when the languages include Japanese, and `'none'` otherwise. Only from Android 15 |

- Readable: yes.
- Writable: yes. It can be written while the view is free.
- Default: `'none'`.
- `'noBreak'` and `'auto'` don't exist on Android 13 and 14; writing them there is a misspelled name.
- It decides where lines can break; which of those places are used is decided by [`breakStrategy`](breakstrategy.md).

### Invalid values

Writing a name this system doesn't have: no exception is thrown, the console prints a warning that lists all available names, and the value doesn't change. From Android 15 it is:

```
[Nacre] lineBreakStyle has no value "tight"; expected one of: none / loose / normal / strict / noBreak / auto, ignored
```

On Android 13 and 14 the warning lists only the first four names. `'unspecified'` is also a misspelled name, not a value.

## Examples

```js
const note = new TextView();
note.text = 'ちょっと待ってください。ラーメンを食べに行きましょう。';
note.textLocales = ['ja-JP'];
if ('lineBreakStyle' in note) {
  note.lineBreakStyle = 'strict';
  console.log(note.lineBreakStyle);
}
```

**Result**: From Android 13 the console prints `strict`; on older systems it prints nothing. After being put in an activity and laid out on several lines, characters such as `っ` and `ー` don't appear at the start of a line.

## Corresponding Android API

`TextView.setLineBreakStyle(int)` and `getLineBreakStyle()` (from Android 13). `LineBreakConfig.LINE_BREAK_STYLE_NO_BREAK` is written `'noBreak'`, and likewise for the rest. `LINE_BREAK_STYLE_UNSPECIFIED` (not specified) has no corresponding value.

## See also

- [`lineBreakWordStyle`](linebreakwordstyle.md): breaking Japanese and Korean between phrases
- [`textLocales`](textlocales.md): the text's language
- [`breakStrategy`](breakstrategy.md): which of the possible break points are used
