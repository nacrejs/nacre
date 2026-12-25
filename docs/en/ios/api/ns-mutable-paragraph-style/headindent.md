---
type: reference
native: NSMutableParagraphStyle.headIndent
---

# `NSMutableParagraphStyle`: `headIndent` property

The **`headIndent`** property is how far lines other than the first are indented from the left.

## Value

A number, in [pt](../units.md).

- Readable and writable.
- Defaults to `0`.
- When a paragraph style is put into an attributed string, a copy of it at that moment is stored. Changing this property afterward doesn't affect attributed strings already created; create a new attributed string and give it to the view again.

### Invalid values

Writes are converted to a number with `Number()`; a value that can't be converted to a finite number throws `TypeError`. A negative number throws `TypeError`:

```
TypeError: headIndent must be a non-negative number
```

## Examples

```js
const style = new NSMutableParagraphStyle();
style.headIndent = 8;
console.log(style.headIndent);
const text = new NSAttributedString('First line\nSecond line', { paragraphStyle: style });
```

**Result**: The console prints `8`. Continuation lines after the first line lay out with this indent (verified in simulator screenshots).

## Corresponding iOS API

`NSMutableParagraphStyle.headIndent`.

## See also

- [`NSMutableParagraphStyle`](../ns-mutable-paragraph-style.md)
- [`NSParagraphStyle.headIndent`](../ns-paragraph-style/headindent.md)
