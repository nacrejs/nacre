---
type: reference
native: "android.view.accessibility.AccessibilityManager#getAccessibilityFocusColor"
---

# `AccessibilityManager`: `accessibilityFocusColor` property

The read-only **`accessibilityFocusColor`** property is the color of the screen reader's focus box. When the screen reader (TalkBack) reads something on the screen, it draws a box around it; that box is the screen reader's focus box. When an app draws its own box meaning "the screen reader is reading this", it uses this color to look the same as the one the system draws.

> **Note**: This property only exists from Android 12. On Android 11 it is missing; check `'accessibilityFocusColor' in manager` before using it.

## Value

A 32-bit ARGB integer (the same integer format accepted by `Color` and [`GradientDrawable.setStroke()`](../gradient-drawable.md)).

- Readable: yes. Every read asks the system for the current value.
- Writable: no. Assigning to it throws `TypeError`.
- The system doesn't announce changes to it, so there is no change event. Read it again when you need it.
- The thickness of the box is [`accessibilityFocusStrokeWidth`](accessibilityfocusstrokewidth.md).

## Examples

```js
const manager = application.accessibilityManager;
const box = new GradientDrawable();
const color = manager.accessibilityFocusColor;
const width = manager.accessibilityFocusStrokeWidth;
if (color !== undefined && width !== undefined) {
  box.setStroke(width, color);
}
console.log(color);
```

**Effect**

- From Android 12, the border of `box` has the same color and thickness as the screen reader's focus box, and the console prints the 32-bit ARGB integer.
- On Android 11 `box` has no border, and the console prints `undefined`.

## Corresponding Android API

`AccessibilityManager.getAccessibilityFocusColor()`, turned into a read-only property. Matches Java by returning a 32-bit ARGB integer.

## See also

- [`accessibilityFocusStrokeWidth`](accessibilityfocusstrokewidth.md): the thickness of the box
- [`Color`](../color.md): constructing and inspecting ARGB color integers
