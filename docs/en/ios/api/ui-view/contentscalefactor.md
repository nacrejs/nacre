---
type: reference
native: UIView.contentScaleFactor
---

# `UIView`: `contentScaleFactor` property

The **`contentScaleFactor`** property is the pixel multiple at which the view's content is drawn: how many pixels 1 pt covers.

## Value

A number, a ratio with no unit.

- Readable and writable.
- Defaults to `1` on a newly created plain `UIView`; text/system controls like `UILabel` default to the screen scale (for example `3` on iPhone).
- Converted with `Number()` on write. If it doesn't convert to a finite number, throws `TypeError: contentScaleFactor must be a finite number, got …`.
- The type it reads back as and reading back a written value (such as `2`) are verified in the acceptance tests; on plain views without custom `draw(_:)`, changing it has no visible effect.

## Examples

```js
const view = new UIView();
console.log(view.contentScaleFactor);
```

**Result**: Prints `1` on a plain `UIView` (and the screen scale such as `3` on controls like `UILabel`).

## Corresponding iOS API

`UIView.contentScaleFactor`.

## See also

- [Units](../units.md): pt and pixels
- [`traitCollection`](traitcollection.md): `displayScale`
