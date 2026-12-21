---
type: reference
native: "android.widget.TextView#setText"
---

# `TextView`: `text` property

The **`text`** property is the text a `TextView` displays.

## Value

A string or [`SpannableStringBuilder`](../spannable-string-builder.md).

- Readable: yes. What you wrote (a string or `SpannableStringBuilder`) reads back unchanged.
- Writable: yes. It can be written while the view is free.
- Default: `''` (an empty string).
- A `\n` in the text is a line break. When the width doesn't fit, the text wraps automatically between words or characters, unless `maxLines` limits the number of lines.
- The string you write reads back unchanged, including characters outside the basic plane such as emoji.
- When given a `SpannableStringBuilder` containing any [`ClickableSpan`](../clickable-span.md), the view automatically routes link taps to dispatch `click` on the tapped span.

### Invalid values

No error. Values other than `SpannableStringBuilder` are converted to a string with `String()`: `label.text = 5` reads back `'5'`. `null` and `undefined` give an empty string.

## Examples

```js
const label = new TextView();
label.text = 'First line\nSecond line';
console.log(label.text.split('\n').length);
```

**Result**: The console prints `2`. After being put in an activity, it is displayed as two lines.

```js
const counter = new TextView();
let taps = 0;
counter.text = 'Tap me';
counter.addEventListener('click', () => {
  taps++;
  counter.text = 'Taps: ' + taps;
});
```

**Effect**: After being put in an activity, it shows "Tap me", and each tap changes the text to "Taps: 1", "Taps: 2", and so on.

## Corresponding Android API

`TextView.setText(CharSequence)` and `getText()`.

## See also

- [`maxLines`](maxlines.md), [`ellipsize`](ellipsize.md): limit the number of lines, add an ellipsis when it doesn't fit
- [Displaying text](../../guides/text.md)
