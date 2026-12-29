---
type: reference
native: android.view.WindowInsets.Type
---

# `WindowInsetsType`

**`WindowInsetsType`** provides static methods returning bitmask integers for window inset types (status bars, navigation bars, soft keyboard, display cutout, etc.). Combine masks with bitwise OR (`|`) and pass them to [`WindowInsets`](window-insets.md) (`getInsets()`, `getInsetsIgnoringVisibility()`, `isVisible()`) and [`WindowInsetsController`](window-insets-controller.md) (`show()`, `hide()`).

**Inheritance**: `WindowInsetsType` does not inherit from any class.

## Constructor

Cannot be constructed with `new`. `new WindowInsetsType()` throws `TypeError`; call its static methods directly.

## Static methods

| Method | Description |
| --- | --- |
| `WindowInsetsType.systemBars()` | Combined mask for status bars, navigation bars, and caption bar |
| `WindowInsetsType.statusBars()` | Mask for status bars |
| `WindowInsetsType.navigationBars()` | Mask for navigation bars |
| `WindowInsetsType.captionBar()` | Mask for the caption bar (freeform window title bar) |
| `WindowInsetsType.ime()` | Mask for the soft keyboard (IME) |
| `WindowInsetsType.displayCutout()` | Mask for the display cutout / camera notch area |
| `WindowInsetsType.systemGestures()` | Mask for system gesture areas |
| `WindowInsetsType.mandatorySystemGestures()` | Mask for mandatory system gesture areas |
| `WindowInsetsType.systemOverlays()` | Mask for system overlays |
| `WindowInsetsType.tappableElement()` | Mask for tappable elements within system bars |

## Example

```js
const mask = WindowInsetsType.systemBars() | WindowInsetsType.displayCutout();

root.addEventListener('insetschange', (e) => {
  const safe = e.insets.getInsets(mask);
  root.setPadding(safe.left, safe.top, safe.right, safe.bottom);
});
```

## Corresponding Android API

`android.view.WindowInsets.Type`.

## See also

- [`WindowInsets`](window-insets.md)
- [`WindowInsetsController`](window-insets-controller.md)
- [`WindowInsetsAnimation`](window-insets-animation.md): `typeMask`
- [Avoiding system bars and cutouts](../guides/window-insets.md)
