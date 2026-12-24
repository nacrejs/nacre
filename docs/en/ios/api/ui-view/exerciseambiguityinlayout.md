---
type: reference
native: "-[UIView exerciseAmbiguityInLayout]"
---

# `UIView`: `exerciseAmbiguityInLayout()` method

The **`exerciseAmbiguityInLayout()`** method switches the view once between its possible results, so you can see by eye where constraints are insufficient.

## Syntax

```
exerciseAmbiguityInLayout()
```

### Parameters

None.

### Return value

None (`undefined`).

### Exceptions

None.

## Examples

```js
const card = new UIView();
if (card.hasAmbiguousLayout) {
  card.exerciseAmbiguityInLayout();
}
```

**Effect**: When multiple valid solutions exist (for example an inequality range), calling this and laying out moves the view to another valid frame.

## Corresponding iOS API

`-[UIView exerciseAmbiguityInLayout]`.

## See also

- [`hasAmbiguousLayout`](hasambiguouslayout.md)
