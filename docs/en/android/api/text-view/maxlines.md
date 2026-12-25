---
type: reference
native: "android.widget.TextView#setMaxLines"
---

# `TextView`: `maxLines` property

The **`maxLines`** property is the maximum number of lines of text to show. When the text lays out into more lines than this, the extra lines aren't shown.

## Value

An integer (0 or greater), or `null`.

- Readable: yes.
- Writable: yes. It can be written while the view is free.
- Default: `null`, no limit on the number of lines.
- A fraction is truncated toward zero: writing `2.7` reads back `2`. A number in a string is converted as usual: `'3'` gives 3.
- The extra lines are simply cut off, with no ellipsis. To show `…` where the text is cut, also write [`ellipsize`](ellipsize.md).
- For the number of lines actually laid out, read [`lineCount`](linecount.md), which never exceeds `maxLines`.
- Setting it back to `null` shows all the lines again.

### Invalid values

- Not a finite number (`'abc'`, `NaN`): throws `TypeError`, for example `maxLines: expected a finite number, got "abc"`.
- A negative number: throws `RangeError`, for example `maxLines: -1 is negative; expected 0 or more`.
- After a throw the value doesn't change. `undefined` is the same as `null`.

## Examples

```js
const name = new TextView();
name.text = 'A very, very long product name that surely can\'t fit on one line, followed by a specification note';
name.maxLines = 1;
name.ellipsize = 'end';
```

**Effect**: After being put in an activity, only one line is shown, and the part that doesn't fit is replaced with `…` at the end.

```js
application.addEventListener('activitycreate', (e) => {
  const root = new LinearLayout();
  root.orientation = 'vertical';
  const summary = new TextView();
  summary.text = 'Line one\nLine two\nLine three';
  summary.maxLines = 2;
  summary.addEventListener('layoutchange', () => {
    console.log(summary.lineCount);
  });
  root.addView(summary);
  e.activity.contentView = root;
});
```

**Result**: After layout the console prints `2`. The third line isn't shown.

## Corresponding Android API

`TextView.setMaxLines(int)` and `getMaxLines()`. Java uses `Integer.MAX_VALUE` for no limit; in JS it is `null`. Java's `setLines(n)` is written as `minLines` and `maxLines` both being `n`.

## See also

- [`ellipsize`](ellipsize.md): where to put the ellipsis when the text doesn't fit
- [`minLines`](minlines.md): the minimum height, in lines
- [`lineCount`](linecount.md): how many lines were actually laid out
