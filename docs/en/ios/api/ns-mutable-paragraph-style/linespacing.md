---
type: reference
native: NSMutableParagraphStyle.lineSpacing
---

# `NSMutableParagraphStyle`: `lineSpacing` property

The **`lineSpacing`** property is the extra space added between lines.

## Value

A number, in [pt](../units.md).

- Readable and writable.
- Defaults to `0`.
- When a paragraph style is put into an attributed string, a copy of it at that moment is stored. Changing this property afterward doesn't affect attributed strings already created; create a new attributed string and give it to the view again.

### Invalid values

Writes are converted to a number with `Number()`; a value that can't be converted to a finite number throws `TypeError`. A negative number throws `TypeError`:

```
TypeError: lineSpacing must be a non-negative number
```

## Examples

```js
const style = new NSMutableParagraphStyle();
style.lineSpacing = 8;
console.log(style.lineSpacing);
const text = new NSAttributedString('First line\nSecond line', { paragraphStyle: style });
```

**Result**: The console prints `8`. The attributed string lays out with this line spacing (verified in simulator screenshots).

## Corresponding iOS API

`NSMutableParagraphStyle.lineSpacing`.

## See also

- [`NSMutableParagraphStyle`](../ns-mutable-paragraph-style.md)
- [`NSParagraphStyle.lineSpacing`](../ns-paragraph-style/linespacing.md)
