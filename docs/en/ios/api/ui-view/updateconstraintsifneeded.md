---
type: reference
native: "-[UIView updateConstraintsIfNeeded]"
---

# `UIView`: `updateConstraintsIfNeeded()` method

The **`updateConstraintsIfNeeded()`** method immediately performs any pending constraint update, including for descendants.

## Syntax

```
updateConstraintsIfNeeded()
```

### Parameters

None.

### Return value

None (`undefined`).

### Exceptions

None.

## Description

Verified in the simulator that `needsUpdateConstraints()` resets to `false` after calling it.

This method only triggers the system's own constraint update.

## Examples

```js
const view = new UIView();
view.updateConstraintsIfNeeded();
```

**Effect**: No visible change.

## Corresponding iOS API

`-[UIView updateConstraintsIfNeeded]`.

## See also

- [`setNeedsUpdateConstraints()`](setneedsupdateconstraints.md), [`needsUpdateConstraints()`](needsupdateconstraints.md)
