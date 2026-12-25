---
type: reference
native: android.graphics.RenderEffect
status: partial
---

# `RenderEffect`

**`RenderEffect`** represents a visual effect applied to a whole view; what you can create now is a Gaussian blur. Write it to a view's [`renderEffect`](view/rendereffect.md), and after the view and its child views are drawn, the whole is blurred.

What is blurred is the content the view itself draws, not what is behind it.

> **Note**: `RenderEffect` exists only from Android 12. On Android 11 there is no global name `RenderEffect`; writing `RenderEffect` directly throws `ReferenceError`, and views have no `renderEffect` property. Check `typeof RenderEffect !== 'undefined'` before using it.

Once created, a `RenderEffect` can't be changed and has no readable members. The same `RenderEffect` can be used on several views at once. To change to a different blur, create a new one and write it to the view.

**Inheritance**: `RenderEffect` doesn't inherit from another class.

## Constructor

It can't be created with `new`. `new RenderEffect()` throws `TypeError`: `Illegal constructor: use RenderEffect.createBlurEffect()`. Create one with the static method below.

## Static methods

[`RenderEffect.createBlurEffect()`](render-effect/createblureffect.md)

Creates a Gaussian blur, with the horizontal and vertical radii given separately, in dp.

## Examples

### Blur a line of text

Starting from a blank app, show a blurred balance on the activity, and tap to make it clear.

```js
application.addEventListener('activitycreate', (e) => {
  const activity = e.activity;
  const root = new LinearLayout();
  root.orientation = 'vertical';
  root.paddingStart = 24;
  root.paddingEnd = 24;

  const balance = new TextView();
  balance.text = '$ 12,345.00';
  balance.textSize = 32;
  if (typeof RenderEffect !== 'undefined') {
    balance.renderEffect = RenderEffect.createBlurEffect({ radiusX: 12, radiusY: 12 });
  }
  balance.addEventListener('click', () => {
    balance.renderEffect = null;
  });

  root.addView(balance);
  activity.contentView = root;

  activity.addEventListener('windowinsetschange', () => {
    const insets = activity.windowInsets;
    if (insets === null) return;
    root.paddingTop = insets.systemBars.top + 24;
  });
});
```

**Effect**

- From Android 12: the balance below the status bar is blurred and the digits can't be made out; tapping makes it clear.
- On Android 11: the balance is clear from the start.

## Corresponding Android API

| Java | JS |
| --- | --- |
| `RenderEffect.createBlurEffect(8f, 8f, Shader.TileMode.CLAMP)` | `RenderEffect.createBlurEffect({ radiusX: 8, radiusY: 8 })` |
| `RenderEffect.createBlurEffect(8f, 8f, Shader.TileMode.DECAL)` | `RenderEffect.createBlurEffect({ radiusX: 8, radiusY: 8, edgeTreatment: 'decal' })` |
| `view.setRenderEffect(effect)` | `view.renderEffect = effect` |
| `view.setRenderEffect(null)` | `view.renderEffect = null` |
| `Build.VERSION.SDK_INT >= Build.VERSION_CODES.S` | `typeof RenderEffect !== 'undefined'` |

Java's radii are in pixels; here they are in dp.

## See also

- [`View`: `renderEffect`](view/rendereffect.md)
- [Set backgrounds, rounded corners, borders and shadows](../guides/appearance.md#blur-a-view)
