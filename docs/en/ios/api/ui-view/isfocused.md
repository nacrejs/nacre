---
type: reference
native: UIView.focused
---

# `UIView`: `isFocused` property

The **`isFocused`** property indicates whether this view has focus right now.

## Value

A boolean. `true`: has focus right now. `false`: doesn't.

- Read-only; assigning to it throws `TypeError`.
- Is `false` on a new `UIView` (checked in acceptance tests). When it changes during focus navigation is **not verified in the simulator**.

## Examples

```js
const view = new UIView();
console.log(view.isFocused);
```

**Result**: A new view prints `false`.

## Corresponding iOS API

`UIView.focused`; the ObjC getter name is `isFocused`.

## See also

- [`canBecomeFocused`](canbecomefocused.md)
