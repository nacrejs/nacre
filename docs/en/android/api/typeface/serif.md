---
type: reference
native: "android.graphics.Typeface#SERIF"
---

# `Typeface.SERIF` static property

The **`Typeface.SERIF`** static property is the system's serif typeface, not italic. In a serif typeface the ends of the strokes have decorative small projections, and it is often used for long body text and headings.

## Value

A [`Typeface`](../typeface.md).

- Readable: yes. Each read returns the same object.
- Writable: no. Assigning to it throws `TypeError`.
- It doesn't change while the app runs, and there is no change notification.
- Which serif typeface it is on each phone is decided by the system.

## Examples

```js
const quote = new TextView();
quote.text = 'The road ahead is long and far';
quote.typeface = Typeface.SERIF;
console.log(quote.typeface === Typeface.SERIF);
```

**Result**: The console prints `true`. After being put in an activity, the text is shown in a serif typeface.

```js
const serifItalic = Typeface.create(Typeface.SERIF, { italic: true });
console.log(serifItalic.isItalic);
```

**Result**: The console prints `true`. `serifItalic` is the italic of the serif typeface.

## Corresponding Android API

`Typeface.SERIF`.

## See also

- [`Typeface.create()`](create.md): change the weight or italic based on it; you can also write `Typeface.create('serif')`
- [`Typeface.DEFAULT`](default.md), [`Typeface.MONOSPACE`](monospace.md): the other two system typefaces
