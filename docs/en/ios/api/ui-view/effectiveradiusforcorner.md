---
type: reference
native: "-[UIView effectiveRadiusForCorner:]"
---

# `UIView`: `effectiveRadiusForCorner()` method

The **`effectiveRadiusForCorner()`** method returns the actual corner radius of one of the view's corners.

## Syntax

```
effectiveRadiusForCorner(corner)
```

### Parameters

**`corner`**

An array of corner names: `'topLeft'`, `'topRight'`, `'bottomLeft'`, `'bottomRight'`.

### Return value

A number, in [pt](../units.md).

### Exceptions

Passing a non-array throws `TypeError: effectiveRadiusForCorner needs an array of names; expected any of: topLeft / topRight / bottomLeft / bottomRight`; passing an unknown corner name throws `TypeError: effectiveRadiusForCorner has no value "…"; expected one of: topLeft / topRight / bottomLeft / bottomRight`.

## Description

In UIKit (iOS 26+), this method evaluates `cornerConfiguration`; since `cornerConfiguration` isn't bound in Nacre yet, setting only `layer.cornerRadius` returns `0`.

## Examples

```js
const card = new UIView();
card.layer.cornerRadius = 12;
console.log(card.effectiveRadiusForCorner(['topLeft']));
```

**Result**: Prints `0` when only `layer.cornerRadius` is set.

## Corresponding iOS API

`-[UIView effectiveRadiusForCorner:]`. `UIRectCornerTopLeft` is written as `['topLeft']`.

## See also

- [`layer`](layer.md): `cornerRadius`
