---
type: reference
native: "android.widget.TextView#setEllipsize"
---

# `TextView`: `ellipsize` property

The **`ellipsize`** property represents where an ellipsis `…` replaces the part that doesn't fit when the text doesn't fit.

## Value

One of the strings below, or `null`:

| Value | Effect |
| --- | --- |
| `'end'` | The ellipsis goes at the end, keeping the beginning |
| `'start'` | The ellipsis goes at the beginning, keeping the end |
| `'middle'` | The ellipsis goes in the middle, keeping the beginning and the end |
| `'marquee'` | No ellipsis; the text scrolls back and forth within one line |
| `null` | No ellipsis; the part that doesn't fit is simply cut off |

- Readable: yes.
- Writable: yes. It can be written while the view is free.
- Default: `null`.
- Text doesn't fit only when the number of lines is limited: use it together with [`maxLines`](maxlines.md).

### Invalid values

Writing a name that isn't in the table: no exception is thrown, a warning that lists all available names is printed to the console, and `ellipsize` keeps its previous value.

## Examples

```js
const name = new TextView();
name.text = 'A very, very long product name that surely can\'t fit on one line, followed by a specification';
name.maxLines = 1;
name.ellipsize = 'end';
```

**Effect**: After being put in an activity, only one line is shown, ending in `…`.

```js
const path = new TextView();
path.text = '/storage/emulated/0/Download/reports/2026/annual-summary.pdf';
path.maxLines = 1;
path.ellipsize = 'middle';
```

**Effect**: Only one line is shown, the middle part is replaced with `…`, and both the leading directories and the trailing file name are visible.

## Corresponding Android API

`TextView.setEllipsize(TextUtils.TruncateAt)` and `getEllipsize()`. `TextUtils.TruncateAt.END` is written as `'end'`, and likewise for the rest; `setEllipsize(null)` is written as `null`.

## See also

- [`maxLines`](maxlines.md): the maximum number of lines to display
- [`lineCount`](linecount.md): how many lines were actually laid out
