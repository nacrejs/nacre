---
type: reference
native: "android.view.View#findFocus"
---

# `View`: `findFocus()` method

The **`findFocus()`** method returns the JS view that currently holds focus within this view or its subtree.

## Syntax

```
findFocus()
```

### Parameters

None.

### Return value

[`View`](../view.md) or `null`.

- Returns `null` while the view is free (not attached to an activity).
- Returns `null` when nothing in the subtree holds focus or when focus is outside JS-created views.

## Corresponding Android API

`View.findFocus()`.

## See also

- [`Activity`: `currentFocus`](../activity/currentfocus.md)
- [`View`: `isFocused`](isfocused.md)
