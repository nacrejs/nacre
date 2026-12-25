---
type: reference
native: "android.widget.TextView#setShiftDrawingOffsetForStartOverhang"
---

# `TextView`: `shiftDrawingOffsetForStartOverhang` property

The **`shiftDrawingOffsetForStartOverhang`** property determines whether, when a stroke of the first character reaches out toward the start, the whole line of text is moved inward so that the part reaching out can be drawn too. In text written left to right, the start is the left side.

> **Note**: This property exists only from Android 15. On Android 11 to 14 views don't have it: `'shiftDrawingOffsetForStartOverhang' in label` is `false`, and assigning to it doesn't throw and has no effect. Check before using it.

## Value

A boolean.

- Readable: yes.
- Writable: yes. It can be written while the view is free.
- Default: `false`.
- `false`: the text is drawn from the start of the content area, and the stroke of the first character that reaches out may be cut off. Several `TextView`s stacked vertically have the starts of their text aligned.
- `true`: the text is moved inward, so the stroke that reaches out is drawn too. The start of this text then sits slightly further in than in other `TextView`s.
- It has an effect only when [`useBoundsForWidth`](useboundsforwidth.md) is `true` (the default).

### Invalid values

No error. The value is converted as a truthy or falsy value: `1` gives `true`.

## Examples

```js
const heading = new TextView();
heading.text = 'fjord';
heading.textSize = 40;
heading.typeface = Typeface.create('serif', { italic: true });
if ('shiftDrawingOffsetForStartOverhang' in heading) {
  heading.shiftDrawingOffsetForStartOverhang = true;
  console.log(heading.shiftDrawingOffsetForStartOverhang);
}
```

**Result**: From Android 15 the console prints `true`; on older systems it prints nothing. After being put in an activity, the stroke of the italic `f` at the start that reaches out to the left is drawn in full.

## Corresponding Android API

`TextView.setShiftDrawingOffsetForStartOverhang(boolean)` and `getShiftDrawingOffsetForStartOverhang()` (from Android 15).

## See also

- [`useBoundsForWidth`](useboundsforwidth.md): measuring the width from the area the glyphs draw in
