---
type: reference
native: "-[UIView updatePropertiesIfNeeded]"
---

# `UIView`: `updatePropertiesIfNeeded()` method

The **`updatePropertiesIfNeeded()`** method immediately performs any pending property update (iOS 26 and later; on iOS versions below 26 this method is `undefined`, so check before calling or use `?.()`).

## Syntax

```
updatePropertiesIfNeeded()
```

### Parameters

None.

### Return value

None (`undefined`).

### Exceptions

None.

## Description

Verified in simulator acceptance to run without throwing.

In ObjC, the property update step is done by overriding `updateProperties`. That can't be overridden here, so for now this method only triggers the system's own update.

## Examples

```js
const view = new UIView();
view.updatePropertiesIfNeeded?.();
```

**Effect**: No visible change.

## Corresponding iOS API

`-[UIView updatePropertiesIfNeeded]` (iOS 26 and later).

## See also

- [`setNeedsUpdateProperties()`](setneedsupdateproperties.md)
