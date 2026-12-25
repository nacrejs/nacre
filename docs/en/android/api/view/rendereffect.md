---
type: reference
native: "android.view.View#setRenderEffect"
---

# `View`: `renderEffect` property

The **`renderEffect`** property is a visual effect applied to the whole view; what can be used now is blur. After the view and its child views are drawn, this effect is applied to the whole.

> **Note**: This property exists only from Android 12. On Android 11 views have no `renderEffect`, and there is no global [`RenderEffect`](../render-effect.md) either. Check `typeof RenderEffect !== 'undefined'` before using it.

## Value

A [`RenderEffect`](../render-effect.md), or `null`.

- Readable: yes. What you read back is the object you wrote.
- Writable: yes. It can be written while the view is free.
- Default: `null`, no effect.
- What is blurred is the content this view itself draws, not what is behind it.
- The same `RenderEffect` can be used on several views at once.
- The blur radius is in dp; after the view is put in an activity it is converted to pixels with that activity's density, and when the user changes the display size it is converted again with the new density.

### Invalid values

When it is neither a `RenderEffect` nor `null`, it throws `TypeError` and the value doesn't change, for example `renderEffect: expected a RenderEffect, got Object`. `undefined` gives `null`.

## Examples

```js
const secret = new TextView();
secret.text = 'Balance $ 12,345.00';
if (typeof RenderEffect !== 'undefined') {
  secret.renderEffect = RenderEffect.createBlurEffect({ radiusX: 8, radiusY: 8 });
  console.log(secret.renderEffect !== null);
}
```

**Result**: From Android 12 the console prints `true`, and after it is put in an activity the balance is too blurred to read; on Android 11 it prints nothing and the text is shown as usual.

```js
const blurred = new TextView();
blurred.text = 'Tap to see clearly';
if (typeof RenderEffect !== 'undefined') {
  blurred.renderEffect = RenderEffect.createBlurEffect({ radiusX: 6, radiusY: 6 });
}
blurred.addEventListener('click', () => {
  blurred.renderEffect = null;
});
```

**Effect**: After a tap, the blur is removed and the text becomes clear.

## Corresponding Android API

`View.setRenderEffect(RenderEffect)`. Java has no corresponding getter; here, the object you wrote is read back.

## See also

- [`RenderEffect`](../render-effect.md): create a blur effect
- [Set backgrounds, rounded corners, borders and shadows](../../guides/appearance.md#blur-a-view)
