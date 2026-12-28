---
type: reference
native: android.graphics.Insets
status: partial
---

# `Insets`

**`Insets`** represents the integer pixel offsets along the four edges (`left`, `top`, `right`, `bottom`) of a rectangle, in **native physical pixels (`px`)**.

`Insets` appears in two places:

- Returned by [`WindowInsets`](window-insets.md) `getInsets(typeMask)` and `getInsetsIgnoringVisibility(typeMask)`.
- Exposed as `lowerBound` and `upperBound` on [`WindowInsetsAnimation`](window-insets-animation.md).

You can also construct and combine `Insets` instances using `Insets.of()`, `Insets.add()`, `Insets.max()`, `Insets.min()`, and `Insets.subtract()`.

**Inheritance**: `Insets` does not inherit from any class.

## Constructor

Cannot be constructed with `new`. `new Insets()` throws `TypeError`; use `Insets.of()` or obtain instances from [`WindowInsets`](window-insets.md).

## Static methods

| Method | Description |
| --- | --- |
| `Insets.of(left, top, right, bottom)` | Creates an `Insets` instance from four native `px` values |
| `Insets.add(a, b)` | Returns component-wise sum `a + b` |
| `Insets.subtract(a, b)` | Returns component-wise difference `a - b` |
| `Insets.max(a, b)` | Returns component-wise maximum of `a` and `b` |
| `Insets.min(a, b)` | Returns component-wise minimum of `a` and `b` |

## Instance properties

| Property | Description |
| --- | --- |
| `left` <small>read-only</small> | Left inset in native `px` |
| `top` <small>read-only</small> | Top inset in native `px` |
| `right` <small>read-only</small> | Right inset in native `px` |
| `bottom` <small>read-only</small> | Bottom inset in native `px` |

## Example

```js
const a = Insets.of(10, 20, 30, 40);
const b = Insets.of(1, 2, 3, 4);
const sum = Insets.add(a, b);
console.log(sum.left, sum.top, sum.right, sum.bottom); // 11 22 33 44
```

## Corresponding Android API

`android.graphics.Insets`.

## See also

- [`WindowInsets`](window-insets.md)
- [`WindowInsetsType`](window-insets-type.md)
- [`WindowInsetsAnimation`](window-insets-animation.md)
- [Units](units.md): native `px`
