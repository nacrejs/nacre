---
type: reference
native: "android.widget.TextView#setHyphenationFrequency"
---

# `TextView`: `hyphenationFrequency` property

The **`hyphenationFrequency`** property determines how much automatic hyphenation is done when breaking lines. Hyphenation splits a word that doesn't fit across two lines and puts a hyphen `-` at the end of the first line.

## Value

One of the strings below:

| Value | Effect |
| --- | --- |
| `'none'` | No automatic hyphenation. A word wider than a whole line, with nowhere else to break, may still be broken in the middle |
| `'normal'` | A light amount of hyphenation, suited to short sentences and chat messages |
| `'full'` | As much hyphenation as possible, so a limited screen fits more text; suited to running text |
| `'normalFast'` | As much as `'normal'`, with a faster algorithm that skips some typographic details around the hyphen (such as kerning). Only from Android 13 |
| `'fullFast'` | As much as `'full'`, with the faster algorithm that skips the same details. Only from Android 13 |

- Readable: yes.
- Writable: yes. It can be written while the view is free.
- Default: `'none'`.
- It needs [`breakStrategy`](breakstrategy.md) to be `'highQuality'` or `'balanced'`. When `breakStrategy` is `'simple'` (the default), a word is hyphenated only when it doesn't fit on a whole line.
- Words are hyphenated by the rules of the text's language ([`textLocales`](textlocales.md)).
- `'normalFast'` and `'fullFast'` don't exist on Android 11 and 12; writing them there is a misspelled name.

### Invalid values

Writing a name this system doesn't have: no exception is thrown, the console prints a warning that lists all available names, and the value doesn't change. From Android 13 it is:

```
[Nacre] hyphenationFrequency has no value "always"; expected one of: none / normal / full / normalFast / fullFast, ignored
```

On Android 11 and 12 the warning lists only the first three names.

## Examples

```js
const body = new TextView();
body.text = 'Internationalization and localization are often abbreviated in software documentation.';
body.textLocales = ['en-US'];
body.breakStrategy = 'highQuality';
body.hyphenationFrequency = 'full';
console.log(body.hyphenationFrequency);
```

**Result**: The console prints `full`. After being put in an activity, a long word that doesn't fit at the end of a line is split across two lines, with a hyphen at the end of the first.

## Corresponding Android API

`TextView.setHyphenationFrequency(int)` and `getHyphenationFrequency()`. `Layout.HYPHENATION_FREQUENCY_NORMAL_FAST` is written `'normalFast'`, and likewise for the rest.

## See also

- [`breakStrategy`](breakstrategy.md): the line breaking that hyphenation works with
- [`textLocales`](textlocales.md): whose language's rules are used to hyphenate
