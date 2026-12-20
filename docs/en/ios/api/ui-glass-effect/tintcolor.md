---
type: reference
native: UIGlassEffect.tintColor
---

# `UIGlassEffect`: `tintColor` property

The **`tintColor`** property is the color the glass is tinted with.

## Value

A [`UIColor`](../ui-color.md) object, or `null`.

- Readable and writable. Accepts only a `UIColor` object or `null` on write; reads back a `UIColor` object or `null`.
- Defaults to `null`: no tint.
- Changing it doesn't affect views already using this effect. The effect view stores a copy taken at the moment of assignment; after the change, assign it to [`effect`](../ui-visual-effect-view/effect.md) again.
- How the tint looks on screen is **not verified in the simulator**.

### Observing changes

No event fires when it changes. Only the App's own code changes it, so no notification is needed.

### Invalid values

Writing a non-`UIColor` value (other than `null`) throws `TypeError`, and `tintColor` keeps its previous value; see [Colors](../ui-color.md#type-validation).

## Examples

```js
const glass = UIGlassEffect.effectWithStyle('clear');
glass.tintColor = UIColor.colorWithRed(1, { green: 0.18, blue: 0.33, alpha: 0.35 });
const chip = new UIVisualEffectView(glass);
```

**Effect**: the glass has a pink tint. **Not verified in the simulator.**

## Corresponding iOS API

`UIGlassEffect.tintColor`.

## See also

- [`isInteractive`](isinteractive.md)
- [Colors](../ui-color.md): available colors and type validation
