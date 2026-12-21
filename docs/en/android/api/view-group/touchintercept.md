---
type: reference
native: "android.view.ViewGroup#onInterceptTouchEvent"
---

# `ViewGroup`: `touchIntercept` property

The **`touchIntercept`** property sets a declarative rule for when the container automatically intercepts touches from its children. With any value other than `'none'`, the native side intercepts on the spot once the threshold is crossed without calling back into JS on every move.

## Value

A string enum (`TouchIntercept`) with these values:

| Value | When it intercepts |
| --- | --- |
| `'none'` | Default. No declarative interception (still delegates to [`touchintercept`](touchintercept-event.md) listeners if any) |
| `'always'` | Intercepts immediately on touch down so children receive no touches |
| `'vertical'` | Intercepts when vertical movement exceeds [`touchSlop`](../view-configuration/touchslop.md) and exceeds horizontal movement |
| `'horizontal'` | Intercepts when horizontal movement exceeds `touchSlop` and exceeds vertical movement |
| `'drag'` | Intercepts when the straight-line drag distance exceeds `touchSlop` (in any direction) |

- Readable: yes. What you read back is the value you wrote.
- Writable: yes. It can be written while free and takes effect once attached to an activity.
- Default: `'none'`.
- If a descendant receiving the touch sets [`disallowsParentIntercept`](../view/disallowsparentintercept.md)` = true`, parent interception is bypassed for moves of that gesture, so `'vertical'`, `'horizontal'`, and `'drag'` will not take it away.

### Invalid values

- Writing an unknown string (or any value whose `String()` conversion is not in the table, including a `Symbol`) logs one warning and leaves the previous value unchanged without throwing.

## Examples

```js
const container = new LinearLayout();
container.orientation = 'vertical';
container.touchIntercept = 'vertical';
container.addEventListener('touchmove', (e) => {
  console.log('Parent took over:', e.pointers[0].y.toFixed(1));
});
```

**Effect**: Tapping a child still clicks it normally; dragging vertically on the child sends `touchcancel` to the child and lets `container` handle the rest of the move.

## Corresponding Android API

Encapsulates common `ViewGroup.onInterceptTouchEvent(MotionEvent ev)` patterns using [`ViewConfiguration.getScaledTouchSlop()`](../view-configuration/touchslop.md).

## See also

- [`touchintercept` event](touchintercept-event.md): let a JS listener decide synchronously per event
- [`View`: `disallowsParentIntercept`](../view/disallowsparentintercept.md): child prevents parent interception
