---
type: reference
native: UIView.restorationIdentifier
---

# `UIView`: `restorationIdentifier` property

The **`restorationIdentifier`** property is the name the system uses to identify this view when saving and restoring interface state.

## Value

A string, or `null`.

- Readable and writable.
- The default is `null`.
- Writing `null` or `undefined` gives `null`; other values are converted to strings.
- Nacre doesn't hook into the system's state restoration.

## Examples

```js
const view = new UIView();
view.restorationIdentifier = 'profile-header';
console.log(view.restorationIdentifier);
```

**Result**: Logs `profile-header`.

## Corresponding iOS API

`UIView.restorationIdentifier`.

## See also

- [`UIView`](../ui-view.md)
