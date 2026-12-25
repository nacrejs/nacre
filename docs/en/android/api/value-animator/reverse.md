---
type: reference
native: "android.animation.ValueAnimator#reverse"
---

# `ValueAnimator`: `reverse()` method

The **`reverse()`** method plays the animation backward: from the last value back to the first value.

## Syntax

```
reverse()
```

### Parameters

None.

### Return value

None (`undefined`).

### Exceptions

`ValueAnimator` doesn't throw. `ObjectAnimator` throws in these two cases:

**`DOMException`** (`InvalidStateError`)

- The target view is free, not in any activity: `Failed to execute 'reverse': the view is not attached to an activity`.

**`RangeError`**

- [`values`](../object-animator/values.md) is outside the range of the target property, for example `reverse: expected a number between 0 and 1, got 2`.

## Description

- When it finishes, [`animatedValue`](animatedvalue.md) is the first value of [`values`](values.md), and [`end`](../animator/end-event.md) is dispatched.
- Called while playing, it turns around from the current position and plays back.

## Examples

```js
const open = new ValueAnimator({ values: [0, 1], duration: 200 });
open.addEventListener('end', () => { console.log(open.animatedValue); });
open.reverse();
```

**Result**: About 200 milliseconds later the console prints `0`.

## Corresponding Android API

`ValueAnimator.reverse()`.

## See also

- [`start()`](../animator/start.md): plays forward
- [`repeatMode`](repeatmode.md): plays back and forth when repeating
