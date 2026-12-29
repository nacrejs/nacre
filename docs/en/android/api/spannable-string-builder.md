---
type: reference
native: android.text.SpannableStringBuilder
---

# `SpannableStringBuilder`

**`SpannableStringBuilder`** is a mutable rich-text buffer that attaches foreground color, background color, absolute size, relative scale, style, underline, strikethrough, typeface, and clickable spans to UTF-16 ranges, rendered via [`TextView.setSpannableText()`](text-view.md) or [`TextView.text`](text-view.md).

**Inheritance**: none.

## Constructor

```js
new SpannableStringBuilder(text?)
```

- With no arguments (`undefined` or `null`), creates an empty buffer.
- `text`: initial plain text string.

## Instance properties

| Property | Description |
| --- | --- |
| `length` <small>read-only</small> | Current plain-text length in UTF-16 code units |

## Instance methods

| Method | Description |
| --- | --- |
| `toString()` | Returns the current plain text |
| `append(text, spans?, flags?)` | Appends `text` with an optional single span or array of spans (`flags` defaults to `'exclusiveExclusive'`); returns `this` |
| `insert(where, text)` | Inserts `text` at `where` (out-of-bounds throws `RangeError`); returns `this` |
| `delete(start, end)` | Deletes `[start, end)` (out-of-bounds throws `RangeError`); returns `this` |
| `replace(start, end, text)` | Replaces `[start, end)` with `text` (out-of-bounds throws `RangeError`); returns `this` |
| `setSpan(span, start, end, flags?)` | Attaches `span` to `[start, end)` (out-of-bounds throws `RangeError`; `flags` defaults to `'exclusiveExclusive'`); returns `this` |
| `removeSpan(span)` | Removes `span`; returns `this` |
| `clearSpans()` | Removes all spans while keeping text; returns `this` |
| `clear()` | Clears both text and spans; returns `this` |
| `getSpans(options?)` | Returns a frozen array of spans overlapping `{ start, end }` (defaults to full range) |
| `getSpanStart(span)` | Returns start index of `span`, or `-1` if absent |
| `getSpanEnd(span)` | Returns end index of `span`, or `-1` if absent |
| `getSpanFlags(span)` | Returns the `SpanFlag` of `span`, or `null` if absent |

`SpanFlag` values: `'exclusiveExclusive'` (default), `'exclusiveInclusive'`, `'inclusiveExclusive'`, and `'inclusiveInclusive'`.

## Examples

```js
const link = new ClickableSpan({ color: Color.BLUE, isUnderlineText: false });
link.addEventListener('click', () => console.log('clicked'));

const ssb = new SpannableStringBuilder('Hi ');
ssb.append('Bold', [new ForegroundColorSpan(Color.RED), new StyleSpan('bold')], 'exclusiveInclusive');
ssb.append(' Link', link);

const tv = new TextView(activity);
tv.setSpannableText(ssb);
```

## Corresponding Android API

`android.text.SpannableStringBuilder`.

## See also

- [`TextView`](text-view.md)
- [`ForegroundColorSpan`](foreground-color-span.md)
- [`BackgroundColorSpan`](background-color-span.md)
- [`AbsoluteSizeSpan`](absolute-size-span.md)
- [`RelativeSizeSpan`](relative-size-span.md)
- [`StyleSpan`](style-span.md)
- [`UnderlineSpan`](underline-span.md)
- [`StrikethroughSpan`](strikethrough-span.md)
- [`TypefaceSpan`](typeface-span.md)
- [`ClickableSpan`](clickable-span.md)
