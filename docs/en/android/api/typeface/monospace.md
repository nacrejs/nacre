---
type: reference
native: "android.graphics.Typeface#MONOSPACE"
---

# `Typeface.MONOSPACE` static property

The **`Typeface.MONOSPACE`** static property is the system's monospace typeface, not italic. In a monospace typeface every character takes the same width, which suits showing code and digits aligned in columns.

## Value

A [`Typeface`](../typeface.md).

- Readable: yes. Each read returns the same object.
- Writable: no. Assigning to it throws `TypeError`.
- It doesn't change while the app runs, and there is no change notification.
- Which monospace typeface it is on each phone is decided by the system.

## Examples

```js
const code = new TextView();
code.text = 'let total = 0;';
code.typeface = Typeface.MONOSPACE;
console.log(code.typeface === Typeface.MONOSPACE);
```

**Result**: The console prints `true`. After being put in an activity, every character takes the same width.

To make only the digits the same width and leave the other characters as usual, don't change the typeface; write `"'tnum'"` in [`fontFeatureSettings`](../text-view/fontfeaturesettings.md).

## Corresponding Android API

`Typeface.MONOSPACE`.

## See also

- [`Typeface.create()`](create.md): change the weight or italic based on it; you can also write `Typeface.create('monospace')`
- [`Typeface.DEFAULT`](default.md), [`Typeface.SERIF`](serif.md): the other two system typefaces
