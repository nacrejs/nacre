---
type: reference
native: "-[UIView updateTraitsIfNeeded]"
---

# `UIView`: `updateTraitsIfNeeded()` method

The **`updateTraitsIfNeeded()`** method immediately performs any pending trait update.

## Syntax

```
updateTraitsIfNeeded()
```

### Parameters

None.

### Return value

None (`undefined`).

### Exceptions

None.

## Description

Verified in simulator acceptance to run without throwing.

## Examples

```js
const view = new UIView();
view.updateTraitsIfNeeded();
```

**Effect**: No visible change.

## Corresponding iOS API

`-[UIView updateTraitsIfNeeded]`.

## See also

- [`traitCollection`](traitcollection.md)
