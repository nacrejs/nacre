---
type: reference
native: "android.widget.TextView#setLineBreakWordStyle"
---

# `TextView`: `lineBreakWordStyle` property

The **`lineBreakWordStyle`** property determines whether Japanese and Korean text breaks lines between any two characters or only between phrases. A phrase is a group of characters that together express one meaning; when lines break between phrases, no phrase is split across two lines.

> **Note**: This property exists only from Android 13. On Android 11 and 12 views don't have it: `'lineBreakWordStyle' in label` is `false`, and assigning to it doesn't throw and has no effect. Check before using it.

## Value

One of the strings below:

| Value | Effect |
| --- | --- |
| `'none'` | Lines don't break by phrase |
| `'phrase'` | Lines break between phrases. No effect when the text's language doesn't support breaking by phrase |
| `'auto'` | Picks by the text's language ([`textLocales`](textlocales.md)) and the number of lines. On Android 15: the same as `'phrase'` when the languages include Korean; the same as `'phrase'` when they include Japanese and the text lays out in fewer than 5 lines; otherwise the same as `'none'`. Only from Android 15 |

- Readable: yes.
- Writable: yes. It can be written while the view is free.
- Default: `'none'`.
- Whether breaking by phrase is supported depends on the text's language: the language written in [`textLocales`](textlocales.md), or the system's language when it isn't written.
- `'auto'` doesn't exist on Android 13 and 14; writing it there is a misspelled name.

### Invalid values

Writing a name this system doesn't have: no exception is thrown, the console prints a warning that lists all available names, and the value doesn't change. From Android 15 it is:

```
[Nacre] lineBreakWordStyle has no value "word"; expected one of: none / phrase / auto, ignored
```

On Android 13 and 14 the warning lists only `none / phrase`.

## Examples

```js
const title = new TextView();
title.text = '新しい機能のお知らせ：今日から使えます';
title.textSize = 24;
title.textLocales = ['ja-JP'];
if ('lineBreakWordStyle' in title) {
  title.lineBreakWordStyle = 'phrase';
  console.log(title.lineBreakWordStyle);
}
```

**Result**: From Android 13 the console prints `phrase`; on older systems it prints nothing. After being put in an activity, when a line doesn't fit, it breaks between phrases and no phrase is split across two lines.

## Corresponding Android API

`TextView.setLineBreakWordStyle(int)` and `getLineBreakWordStyle()` (from Android 13). `LineBreakConfig.LINE_BREAK_WORD_STYLE_PHRASE` is written `'phrase'`, and likewise for the rest. `LINE_BREAK_WORD_STYLE_UNSPECIFIED` (not specified) has no corresponding value.

## See also

- [`lineBreakStyle`](linebreakstyle.md): which characters may start a line
- [`textLocales`](textlocales.md): the text's language
