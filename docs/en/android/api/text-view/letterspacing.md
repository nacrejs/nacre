---
type: reference
native: "android.widget.TextView#setLetterSpacing"
---

# `TextView`: `letterSpacing` property

The **`letterSpacing`** property is the extra distance added between characters, in em, which is a multiple of the text size.

## Value

A number, which can be fractional or negative.

- Readable: yes.
- Writable: yes. It can be written while the view is free.
- Default: `0`, no distance added between characters.
- A positive number spreads the characters apart: `0.1` adds a tenth of the text size between every two characters, which is 1.6 dp for 16 dp text.
- A negative number pulls the characters closer.
- The unit is a multiple of the text size, so when [`textSize`](textsize.md) changes, or the system's font size changes, the letter spacing changes in proportion and doesn't need to be rewritten.

### Invalid values

Not a finite number (`'abc'`, `NaN`, `undefined`): throws `TypeError` and the value doesn't change. For example `letterSpacing: expected a finite number, got "abc"`. A number in a string is converted as usual: `'0.1'` gives 0.1.

## Examples

```js
const heading = new TextView();
heading.text = 'NACRE';
heading.textSize = 20;
heading.letterSpacing = 0.2;
console.log(heading.letterSpacing);
```

**Result**: The console prints `0.2`. After being put in an activity, each pair of letters gets 4 dp extra between them, and the whole line is wider than without letter spacing.

```js
const dense = new TextView();
dense.text = 'Tight title';
dense.letterSpacing = -0.05;
```

**Effect**: After being put in an activity, the characters sit closer together.

## Corresponding Android API

`TextView.setLetterSpacing(float)` and `getLetterSpacing()`. The unit is also em.

## See also

- [`textSize`](textsize.md): the text size, which the letter spacing is a multiple of
- [`lineHeight`](lineheight.md): the distance between lines
- [Units](../units.md#numbers-without-a-unit)
