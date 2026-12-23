---
type: reference
native: android.text.SpannableStringBuilder
status: partial
---

# `SpannableStringBuilder`

**`SpannableStringBuilder`** is a mutable rich text buffer that attaches foreground/background colors, sizes, bold/italic styles, underlines, strikethroughs, custom typefaces, and clickable links to UTF-16 ranges before assigning to [`TextView.text`](text-view/text.md).

`EditText` remains plain text only; assigning a `SpannableStringBuilder` to [`EditText.text`](edit-text.md) converts it via `toString()`.

**Inheritance**: None.

## Constructor

`new SpannableStringBuilder(text?)`

Creates an empty buffer, or initializes it with `text`.

## Instance properties

| Property | Description |
| --- | --- |
| `length` <small>read-only</small> | Length of the plain text in UTF-16 code units |

## Instance methods

| Method | Description |
| --- | --- |
| `toString()` | Returns the plain text string |
| `append(text, spans?, flags?)` | Appends `text` and optionally applies one span or an array of spans; returns `this` |
| `insert(where, text)` | Inserts `text` at `where`, updating existing spans per their boundary flags; returns `this` |
| `delete(start, end)` | Deletes `[start, end)` and updates or removes affected spans per AOSP rules; returns `this` |
| `replace(start, end, text)` | Replaces `[start, end)` with `text` and updates or removes affected spans per AOSP rules; returns `this` |
| `setSpan(span, start, end, flags?)` | Sets `span` on `[start, end)`; moves an existing span instead of duplicating. Defaults to `'exclusiveExclusive'` |
| `removeSpan(span)` | Removes `span`; returns `this` |
| `clearSpans()` | Removes all spans while keeping text; returns `this` |
| `clear()` | Clears both text and spans; returns `this` |
| `getSpans(options?)` | Returns a frozen array of spans overlapping `{ start, end }` (entire text by default) |
| `getSpanStart(span)` | Start offset of `span`, or `-1` if not attached |
| `getSpanEnd(span)` | End offset of `span`, or `-1` if not attached |
| `getSpanFlags(span)` | Boundary flag (`SpanFlag`), or `null` if not attached |

Supported `flags`: `'exclusiveExclusive'` (default), `'exclusiveInclusive'`, `'inclusiveExclusive'`, `'inclusiveInclusive'`. When `delete` or non-empty `replace` collapses a span inside the edited range, bounds follow `android.text.SpannableStringBuilder`: only `'exclusiveExclusive'` spans are automatically removed, while the other three flags remain attached with updated `MARK`/`POINT` bounds (and all four flags stay spanning the new text on an exact `[start, end)` non-empty `replace`).

## Examples

```js
const link = new ClickableSpan({ color: '#1976d2' });
link.addEventListener('click', () => console.log('Open terms'));

const text = new SpannableStringBuilder()
  .append('I agree to the ')
  .append('Terms of Service', [new StyleSpan('bold'), link]);

const tv = new TextView();
tv.text = text;
```

## Corresponding Android API

`android.text.SpannableStringBuilder`.

## See also

- [`TextView`](text-view.md)
- [`ClickableSpan`](clickable-span.md)
