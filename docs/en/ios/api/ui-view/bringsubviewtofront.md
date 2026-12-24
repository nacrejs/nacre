---
type: reference
native: "-[UIView bringSubviewToFront:]"
---

# `UIView`: `bringSubviewToFront()` method

The **`bringSubviewToFront()`** method moves a subview to the top.

## Syntax

```
bringSubviewToFront(view)
```

### Parameters

**`view`**

A subview of the receiver.

### Return value

None (`undefined`).

### Exceptions

**`TypeError`**

The argument isn't a view (another native object, `null`, a number, or missing): `bringSubviewToFront needs a UIView`.

When `view` isn't a subview of the receiver, the call is silently ignored without throwing and `subviews` is unchanged.

## Examples

```js
const page = new UIView();
const a = new UIView();
a.frame = new CGRect(40, 300, 120, 120);
a.backgroundColor = UIColor.systemRedColor;
const b = new UIView();
b.frame = new CGRect(100, 360, 120, 120);
b.backgroundColor = UIColor.systemBlueColor;
page.addSubview(a);
page.addSubview(b);

page.bringSubviewToFront(a);
console.log(page.subviews[1] === a);
```

**Effect**: The overlapping area now shows red. The console prints `true`.

## Corresponding iOS API

`-[UIView bringSubviewToFront:]`.

## See also

- [`sendSubviewToBack()`](sendsubviewtoback.md)
- [`insertSubview()`](insertsubview.md)
- [Changing the stacking order](../../guides/views.md#adjusting-stacking-order)
