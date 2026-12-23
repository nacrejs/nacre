---
type: reference
native: UIWindowScene.closureConfirmation
---

# `UIWindowScene`: `closureConfirmation` property

The **`closureConfirmation`** property corresponds to the window closure confirmation property added in iOS 27.0.

## Value

`unknown` (iOS 27 and later); on systems below iOS 27 and in the current runtime, reading returns `undefined`.

- Read-only. Assigning to it throws `TypeError`.
- Measured on the iOS 26 simulator: reading returns `undefined`.

## Examples

```js
application.addEventListener('sceneconnect', (e) => {
  console.log(e.scene.closureConfirmation);
});
```

**Result**: on iOS 26, logs `undefined`.

## Corresponding iOS API

`UIWindowScene.closureConfirmation` (iOS 27.0 and later).
