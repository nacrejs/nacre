---
type: reference
native: "android.widget.TextView#setLocalePreferredLineHeightForMinimumUsed"
---

# `TextView`: `isLocalePreferredLineHeightForMinimumUsed` property

The **`isLocalePreferredLineHeightForMinimumUsed`** property determines whether every line is at least as tall as the text's language usually needs. Different languages usually need different line heights: for example, Japanese characters are taller than Latin letters, so Japanese lines are taller than English ones.

> **Note**: This property exists only from Android 15. On Android 11 to 14 views don't have it: `'isLocalePreferredLineHeightForMinimumUsed' in label` is `false`, and assigning to it doesn't throw and has no effect. Check before using it.

## Value

A boolean.

- Readable: yes.
- Writable: yes. It can be written while the view is free.
- Default: `false` on `TextView`, `true` on [`EditText`](../edit-text.md).
- `true`: every line is at least as tall as the text's language usually needs. The language is the one written in [`textLocales`](textlocales.md), or the system's language when it isn't written. For example, when the language is Japanese, a line containing only English still gets the height of a Japanese line. When the characters on a line are taller than that (such as Burmese), the taller height is used.
- `false`: each line's height follows only the characters actually used on that line.
- When [`minimumFontMetrics`](minimumfontmetrics.md) isn't `null`, this property has no effect, and the minimum for each line follows `minimumFontMetrics`.

### Invalid values

No error. The value is converted as a truthy or falsy value: `1` gives `true`.

## Examples

```js
const greeting = new TextView();
greeting.text = 'Hello';
greeting.textLocales = ['ja-JP'];
if ('isLocalePreferredLineHeightForMinimumUsed' in greeting) {
  greeting.isLocalePreferredLineHeightForMinimumUsed = true;
  console.log(greeting.isLocalePreferredLineHeightForMinimumUsed);
}
```

**Result**: From Android 15 the console prints `true`; on older systems it prints nothing. After being put in an activity, the line contains only English but is as tall as a Japanese line.

## Corresponding Android API

`TextView.setLocalePreferredLineHeightForMinimumUsed(boolean)` and `isLocalePreferredLineHeightForMinimumUsed()` (from Android 15). Writing `true` is the same as passing the metrics from `Paint.getFontMetricsForLocale()` to `setMinimumFontMetrics()`. Both defaults were measured on a Pixel 6 (Android 17): a `TextView` created without the system theme's style is `false`, and an `EditText` is `true`.

## See also

- [`minimumFontMetrics`](minimumfontmetrics.md): giving each line a minimum height yourself
- [`textLocales`](textlocales.md): the text's language
