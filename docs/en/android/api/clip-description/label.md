---
type: reference
native: "android.content.ClipDescription#getLabel"
---

# `ClipDescription`: `label` property

The read-only **`label`** property is the label for the user, saying what this content is, such as `'Order number'`. The app that put it on the clipboard gave it.

## Value

A string, or `null`.

- Readable: yes.
- Writable: no. Assigning to it throws `TypeError`.
- It is `null` when there is no label.
- For one created with [`new ClipData()`](../clip-data/constructor.md): it is the `label` given to the constructor, converted with `String()`; `null` if not given.
- For one read from the clipboard: it is the label the app that put it there gave.

## Examples

```js
// @ts-expect-error a number is converted with String()
const clip = new ClipData({ label: 5, items: [{ text: '42' }] });
console.log(typeof clip.description.label, clip.description.label);
```

**Result**: The console prints `string 5`.

## Corresponding Android API

`ClipDescription.getLabel()`. Java gives a `CharSequence`; here it is a string.

## See also

- [`ClipData()`](../clip-data/constructor.md): give a label when constructing
