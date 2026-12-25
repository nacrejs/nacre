---
type: reference
native: "android.widget.TextView#setMinLines"
---

# `TextView`: `minLines` property

The **`minLines`** property is the minimum height of the view, in lines of text. When the text has fewer lines than this, the view still has this many lines of height.

## Value

An integer, 0 or greater.

- Readable: yes.
- Writable: yes. It can be written while the view is free.
- Default: `0`, the height is based only on the actual number of lines of text.
- A fraction is truncated toward zero. A number in a string is converted as usual. `null` gives 0.
- It only affects the height of the view, not the text. [`lineCount`](linecount.md) still reads the number of lines the text actually lays out into: for one line of text with `minLines = 2`, `lineCount` is `1`.

### Invalid values

- Not a finite number (`'abc'`, `NaN`, `undefined`): throws `TypeError`, for example `minLines: expected a finite number, got "abc"`.
- A negative number: throws `RangeError`, for example `minLines: -1 is negative; expected 0 or more`.
- After a throw the value doesn't change.

## Examples

```js
const desc = new TextView();
desc.text = 'Intro';
desc.minLines = 2;
desc.maxLines = 2;
desc.ellipsize = 'end';
console.log(desc.minLines, desc.maxLines);
```

**Result**: The console prints `2 2`. After being put in an activity, `desc` takes exactly two lines of height however long the text is, so a row of cards in a list is the same height.

## Corresponding Android API

`TextView.setMinLines(int)` and `getMinLines()`. Java's `setLines(n)` is written as `minLines` and `maxLines` both being `n`.

## See also

- [`maxLines`](maxlines.md): the maximum number of lines to show
- [`lineCount`](linecount.md): how many lines were actually laid out
