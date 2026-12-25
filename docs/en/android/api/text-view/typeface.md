---
type: reference
native: "android.widget.TextView#setTypeface"
---

# `TextView`: `typeface` property

The **`typeface`** property is the typeface used to draw the text: which font family, how bold, and whether it is italic.

## Value

A [`Typeface`](../typeface.md), or `null`.

- Readable: yes. What you read back is the object you wrote, so you can compare it with `===`.
- Writable: yes. It can be written while the view is free.
- Default: [`Typeface.DEFAULT`](../typeface/default.md).
- `null`: the system's default typeface. It reads back as `null`.
- A typeface object is immutable. To change the weight or make it italic, get a new typeface with [`Typeface.create()`](../typeface/create.md) and write that.
- The same `Typeface` can be written to many views at once.
- After the typeface changes, the variable-font axes written in [`fontVariationSettings`](fontvariationsettings.md), [`lineHeight`](lineheight.md), [`firstBaselineToTopHeight`](firstbaselinetotopheight.md) and [`lastBaselineToBottomHeight`](lastbaselinetobottomheight.md) keep the values you wrote and don't need to be rewritten.

### Invalid values

Not a `Typeface` and not `null`: throws `TypeError` and the value doesn't change. For example, writing a font family name `'serif'` gives the error `typeface: expected a Typeface, got "serif"`. A font family name has to go through `Typeface.create()` first: `Typeface.create('serif')`.

## Examples

```js
const title = new TextView();
title.text = 'Title';
const bold = Typeface.create(null, { weight: 700 });
title.typeface = bold;
console.log(title.typeface === bold);
```

**Result**: The console prints `true`. After being put in an activity, the title is shown in the bold of the system's default font family.

```js
const code = new TextView();
code.text = 'const answer = 42;';
code.typeface = Typeface.MONOSPACE;
code.typeface = null;
console.log(code.typeface);
```

**Result**: The console prints `null`. `code` goes back to the system's default typeface.

## Corresponding Android API

`TextView.setTypeface(Typeface)` and `getTypeface()`. Java's `setTypeface(Typeface, int style)` is written in JS as `tv.typeface = Typeface.create(tf, { weight, italic })`: weight and italic belong to the typeface, not to the view.

## See also

- [`Typeface`](../typeface.md): where to get a typeface object
- [`fontVariationSettings`](fontvariationsettings.md): the axes of a variable font
- [Displaying text](../../guides/text.md)
