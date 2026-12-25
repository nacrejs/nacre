---
type: reference
native: "android.widget.TextView#setBreakStrategy"
---

# `TextView`: `breakStrategy` property

The **`breakStrategy`** property determines how the places to break lines are chosen when the text is laid out on several lines.

## Value

One of the strings below:

| Value | Effect |
| --- | --- |
| `'simple'` | Lays out line after line, breaking each line when the next word no longer fits. Editing later text usually leaves the lines already laid out above it unchanged, which suits text the user is typing |
| `'highQuality'` | Looks at the whole paragraph to choose the breaks, so the line lengths are more even |
| `'balanced'` | Makes the lines as close to the same length as possible |

- Readable: yes.
- Writable: yes. It can be written while the view is free.
- Default: `'simple'`, on both `TextView` and [`EditText`](../edit-text.md).
- Automatic hyphenation (splitting a word across two lines with a hyphen at the end of the first) also needs [`hyphenationFrequency`](hyphenationfrequency.md). `'highQuality'` and `'balanced'` hyphenate according to it; `'simple'` hyphenates only when a single word doesn't fit on a whole line.
- It chooses which of the possible break points to use. Where breaks are possible is decided by [`lineBreakStyle`](linebreakstyle.md) and [`lineBreakWordStyle`](linebreakwordstyle.md).

### Invalid values

Writing a name that isn't in the table: no exception is thrown, the console prints a warning that lists all available names, and the value doesn't change:

```
[Nacre] breakStrategy has no value "fast"; expected one of: simple / highQuality / balanced, ignored
```

## Examples

```js
const article = new TextView();
article.text = 'Typography on small screens needs careful line breaking, especially for long words.';
article.breakStrategy = 'balanced';
console.log(article.breakStrategy);
```

**Result**: The console prints `balanced`. After being put in an activity and laid out on several lines, the lines are close in length.

## Corresponding Android API

`TextView.setBreakStrategy(int)` and `getBreakStrategy()`. `Layout.BREAK_STRATEGY_HIGH_QUALITY` is written `'highQuality'`, and likewise for the rest.

Java's documentation says `TextView` defaults to `BREAK_STRATEGY_HIGH_QUALITY`; that comes from the system theme's default style. Nacre's `TextView` is created without that style, and on a Pixel 6 (Android 17) it measures as `BREAK_STRATEGY_SIMPLE`, so the default is `'simple'`.

## See also

- [`hyphenationFrequency`](hyphenationfrequency.md): automatic hyphenation
- [`justificationMode`](justificationmode.md): justified text
- [`lineBreakStyle`](linebreakstyle.md): how strict the line breaking rules for Chinese and Japanese are
