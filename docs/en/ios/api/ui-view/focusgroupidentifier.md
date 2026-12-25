---
type: reference
native: UIView.focusGroupIdentifier
---

# `UIView`: `focusGroupIdentifier` property

The **`focusGroupIdentifier`** property is the name of the focus group the view belongs to. When focus moves around the interface with a keyboard, elements in the same group are switched between together.

## Value

A string, or `null`.

- Readable and writable.
- The default is `null`.
- Writing `null` or `undefined` gives `null`; other values are converted to strings.

## Examples

```js
const toolbar = new UIView();
toolbar.focusGroupIdentifier = 'toolbar';
console.log(toolbar.focusGroupIdentifier);
```

**Result**: Prints `toolbar`.

## Corresponding iOS API

`UIView.focusGroupIdentifier`.

## See also

- [`canBecomeFocused`](canbecomefocused.md)
