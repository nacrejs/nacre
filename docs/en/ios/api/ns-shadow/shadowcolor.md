---
type: reference
native: NSShadow.shadowColor
---

# `NSShadow`: `shadowColor` property

The **`shadowColor`** property is the shadow's color.

## Value

[`UIColor`](../ui-color.md) | `null`.

- Readable and writable.
- The default is black at one-third opacity (verified in the acceptance tests to read back as a `UIColor` instance).
- After writing `null`, no shadow is drawn.

### Invalid values

Passing a non-`UIColor` value (such as a string, number, or other native object) throws `TypeError` (for example, `shadowColor needs a native object or null, got "notacolor"`), and the color keeps its previous value; see [`UIColor`](../ui-color.md#type-validation).

## Examples

```js
const shadow = new NSShadow();
shadow.shadowColor = UIColor.colorWithRed(0, { green: 0, blue: 0, alpha: 0.4 });
console.log(shadow.shadowColor instanceof UIColor);
```

**Result**: The console prints `true`.

## Corresponding iOS API

`NSShadow.shadowColor`. Both ObjC and JS use a `UIColor` object (or `null`).

## See also

- [`UIColor`](../ui-color.md)
