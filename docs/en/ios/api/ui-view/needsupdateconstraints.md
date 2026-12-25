---
type: reference
native: "-[UIView needsUpdateConstraints]"
---

# `UIView`: `needsUpdateConstraints()` method

The **`needsUpdateConstraints()`** method returns whether this view has a pending constraint update.

## Syntax

```
needsUpdateConstraints()
```

### Parameters

None.

### Return value

A boolean. `true`: the view has been marked and not yet updated. `false`: there is no pending update.

### Exceptions

None.

## Description

Verified in simulator acceptance: `true` on a new view, turns `false` after `updateConstraintsIfNeeded()`, and `true` after `setNeedsUpdateConstraints()`.

## Examples

```js
const view = new UIView();
view.setNeedsUpdateConstraints();
console.log(view.needsUpdateConstraints());
```

**Result**: Logs `true`.

## Corresponding iOS API

`-[UIView needsUpdateConstraints]`.

## See also

- [`setNeedsUpdateConstraints()`](setneedsupdateconstraints.md)
