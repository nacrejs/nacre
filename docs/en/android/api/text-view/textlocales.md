---
type: reference
native: "android.widget.TextView#setTextLocales"
---

# `TextView`: `textLocales` property

The **`textLocales`** property is the language of this text, in order of preference, each written as a BCP 47 language tag.

A language tag is the standard way to write a language: the language code comes first, followed by other parts joined with `-`, such as the script (`'zh-Hant'`, Traditional Chinese) or the region (`'ja-JP'`, Japanese as used in Japan). The text's language decides these things:

- Which glyphs are used for characters shared by several languages. Many Han characters are written slightly differently in Chinese and Japanese, such as `直` and `骨`, and the same character is drawn differently depending on the language.
- The hyphenation rules; see [`hyphenationFrequency`](hyphenationfrequency.md).
- The line breaking rules: `'auto'` in [`lineBreakStyle`](linebreakstyle.md) and [`lineBreakWordStyle`](linebreakwordstyle.md) picks by it.
- When [`isLocalePreferredLineHeightForMinimumUsed`](islocalepreferredlineheightforminimumused.md) is `true`, every line is at least as tall as the language usually needs.

## Value

An array of strings, or `null`.

- Readable: yes. What you read back is the tags you wrote, as a frozen copy: changing the original array afterwards doesn't affect it. To change it, write the whole value again.
- Writable: yes. It can be written while the view is free.
- Default: `null`, which uses the languages in the system settings. Writing `null` back does the same.
- Each item in the array is first converted to a string with `String()`.
- Only the form of a tag is checked, not whether the language exists. The form is: parts separated by `-`, the first being 2 to 8 letters, each following one 1 to 8 letters or digits. `'zh_CN'` (with an underscore) is wrong.

### Invalid values

- Neither an array nor `null`, such as a string: throws `TypeError`, for example `textLocales: expected an array of language tags or null, got "ja-JP"`. A single language must also be written as an array: `['ja-JP']`.
- An empty array: throws `RangeError`: `textLocales: expected at least one language tag, or null`. To specify no language, write `null`.
- An item in the wrong form: no exception is thrown, the console prints a warning, the whole array is ignored, and the value doesn't change:

```
[Nacre] textLocales: "ja_JP!" is not a well-formed language tag, ignored
```

After a throw the value doesn't change. `undefined` is the same as `null`.

## Examples

```js
const word = new TextView();
word.text = '直骨';
word.textSize = 40;
word.textLocales = ['ja-JP'];
console.log(JSON.stringify(word.textLocales));
```

**Result**: The console prints `["ja-JP"]`. After being put in an activity, the two characters are drawn with Japanese glyphs.

```js
const label = new TextView();
const tags = ['zh-Hant', 'en'];
label.textLocales = tags;
tags.push('ja');
console.log(JSON.stringify(label.textLocales), Object.isFrozen(label.textLocales));
```

**Result**: The console prints `["zh-Hant","en"] true`. Changing `tags` after writing it doesn't change `textLocales`.

## Corresponding Android API

`TextView.setTextLocales(LocaleList)` and `getTextLocales()`. `LocaleList.forLanguageTags("ja-JP,en")` is written `['ja-JP', 'en']`. Java accepts neither `null` nor an empty list; here `null` means the system's languages, corresponding to Java's `LocaleList.getDefault()`, and an empty array throws `RangeError`.

## See also

- [`hyphenationFrequency`](hyphenationfrequency.md): automatic hyphenation
- [`lineBreakStyle`](linebreakstyle.md), [`lineBreakWordStyle`](linebreakwordstyle.md): line breaking for Chinese, Japanese, and Korean
- [`imeHintLocales`](../edit-text/imehintlocales.md): the languages the keyboard should offer
