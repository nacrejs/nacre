---
type: reference
native: "android.widget.TextView#setGravity"
---

# `TextView`: `gravity` property

The **`gravity`** property represents which side of the view the text sits on: when the view is larger than the text, which edge the text sits against, or whether it is centered.

## Value

An array of strings. Each direction takes at most one name, and you can add two clipping switches:

| Direction | Name | Effect |
| --- | --- | --- |
| Horizontal | `'start'` | Against the starting side. In left-to-right languages, the left side |
| Horizontal | `'end'` | Against the ending side. In left-to-right languages, the right side |
| Horizontal | `'left'` | Against the left, regardless of language direction |
| Horizontal | `'right'` | Against the right, regardless of language direction |
| Horizontal | `'centerHorizontal'` | Centered horizontally |
| Horizontal | `'fillHorizontal'` | Stretched to fill horizontally |
| Vertical | `'top'` | Against the top |
| Vertical | `'bottom'` | Against the bottom |
| Vertical | `'centerVertical'` | Centered vertically |
| Vertical | `'fillVertical'` | Stretched to fill vertically |
| Clipping | `'clipHorizontal'` | The part of the text beyond the view's left and right edges is clipped |
| Clipping | `'clipVertical'` | The part of the text beyond the view's top and bottom edges is clipped |

- Readable: yes. What you read back is a frozen copy of the array you wrote, in the same order, and a direction you didn't write isn't filled in.
- Writable: yes. It can be written while the view is free. Changing the original array after writing doesn't change the property.
- Default: `['start', 'top']`.
- When only one direction is written, the other direction is the system default: start horizontally, top vertically.
- `[]` means both directions use the system default.
- How multi-line text is aligned within a line is also affected by [`textAlignment`](../view/textalignment.md). When it is the default `'gravity'`, it follows the horizontal direction here.

### Invalid values

- A name that isn't recognized: no exception is thrown, a warning that lists all available names is printed to the console, the whole array has no effect, and the property keeps its previous value. For example, `[Nacre] gravity has no value "sideways"; expected one of: left / right / centerHorizontal / fillHorizontal / start / end / top / bottom / centerVertical / fillVertical / clipHorizontal / clipVertical, ignored`.
- Two names in the same direction: a warning is likewise printed and the value doesn't change, for example `[Nacre] gravity: "left" and "right" are both horizontal; give at most one per direction, ignored`.
- `'center'` and `'fill'` aren't accepted: to center in both directions, write `['centerHorizontal', 'centerVertical']`. Writing them also gives a warning and the value doesn't change.
- Not an array (for example just `'top'`): `TypeError` is thrown.

## Examples

```js
const badge = new TextView();
badge.text = '9';
badge.gravity = ['centerHorizontal', 'centerVertical'];
console.log(badge.gravity.join(', '));
```

**Result**: The console prints `centerHorizontal, centerVertical`. When the view is larger than the text, the `9` is shown in the exact center of the view.

## Corresponding Android API

`TextView.setGravity(int)` and `getGravity()`. `Gravity.CENTER_HORIZONTAL | Gravity.BOTTOM` is written as `['centerHorizontal', 'bottom']`. Java's `Gravity.CENTER` is written as `['centerHorizontal', 'centerVertical']`.

## See also

- [`textAlignment`](../view/textalignment.md): how multi-line text is aligned within a line
- [Enums](../enums.md#choosing-several-at-once-an-array-of-strings): the rules for the array form
