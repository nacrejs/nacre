---
type: reference
native: UISheetPresentationControllerDetent.backgroundEffect
---

# `UISheetPresentationControllerDetent`: `backgroundEffect` property

The **`backgroundEffect`** property configures the background visual effect applied when the sheet rests at this detent (requires iOS 26.1+).

## Value

[`UIVisualEffect`](../ui-visual-effect.md) (such as [`UIBlurEffect`](../ui-blur-effect.md) or [`UIGlassEffect`](../ui-glass-effect.md)), or `null`.

- Read-write.
- On iOS 26.1 and later, defaults to `null` (uses the system default).
- Below iOS 26.1, reading returns `undefined`, and writing throws `NotSupportedError: backgroundEffect requires iOS 26.1+`.

## Examples

```js
const medium = UISheetPresentationControllerDetent.mediumDetent();
medium.backgroundEffect = UIBlurEffect.effectWithStyle('systemMaterial');
```

**Effect**: when the sheet rests at the medium detent, applies the system material blur effect. **The rendered visual appearance is not verified in the simulator.**

## Corresponding iOS API

`UISheetPresentationControllerDetent.backgroundEffect` (`API_AVAILABLE(ios(26.1))`).

## See also

- [`UIVisualEffect`](../ui-visual-effect.md)
- [`UISheetPresentationControllerDetent`](../ui-sheet-presentation-controller-detent.md)
