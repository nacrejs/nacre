---
type: reference
native: "android.app.Activity#getCurrentFocus"
---

# `Activity`: `currentFocus` property

The read-only **`currentFocus`** property returns the JS view in this activity that currently holds focus.

## Value

[`View`](../view.md) or `null`.

- Readable: yes.
- Writable: no.
- Returns `null` after the activity is destroyed or when focus is not on a JS-created view.

## Example

```js
// Clear focus and hide the keyboard when tapping outside inputs
root.addEventListener('click', () => {
  activity.currentFocus?.blur();
});
```

## Corresponding Android API

`Activity.getCurrentFocus()`.

## See also

- [`View`: `findFocus()`](../view/findfocus.md)
- [`View`: `focus()`](../view/focus.md), [`blur()`](../view/blur.md)
