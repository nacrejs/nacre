---
type: reference
native: "android.view.View#setScrollIndicators"
---

# `View`: `scrollIndicators` property

The **`scrollIndicators`** property lists which edges of the view get a scroll indicator line: when the content can still scroll toward an edge, a thin line is drawn on that edge.

## Value

An array of strings, each one of these:

| Value | Which edge |
| --- | --- |
| `'top'` | The top edge |
| `'bottom'` | The bottom edge |
| `'left'` | The left edge |
| `'right'` | The right edge |
| `'start'` | The edge at the start of the layout direction: the left edge when laid out left to right |
| `'end'` | The edge at the end of the layout direction: the right edge when laid out left to right |

- Readable: yes. The array you read is frozen and can't be modified; it reads back in the order you wrote it.
- Writable: yes. It can be written while the view is free. To change it, write a new array.
- Default: `[]`: no edge is drawn.

### Invalid values

- An unrecognized name in the array: the whole write has no effect, the value doesn't change, and the console prints a warning:

  ```
  [Nacre] scrollIndicators has no value "sideways"; expected one of: top / bottom / left / right / start / end, ignored
  ```

- Not an array: throws `TypeError`, for example `scrollIndicators: expected an array, got "top"`.

## Examples

```js
const scroller = new ScrollView();
scroller.scrollIndicators = ['top', 'bottom'];
console.log(scroller.scrollIndicators.join(','));
```

**Result**: The console prints `top,bottom`. After `scroller` is put in an activity, there is a thin line on the top edge when there is more content above, and one on the bottom edge when there is more content below.

## Corresponding Android API

`View.setScrollIndicators(int)` and `getScrollIndicators()`. Java's bitmask is written as an array of strings: `SCROLL_INDICATOR_TOP | SCROLL_INDICATOR_BOTTOM` is written as `['top', 'bottom']`.

## See also

- [`isVerticalFadingEdgeEnabled`](isverticalfadingedgeenabled.md): another way to hint that there is more content
- [Choosing several at once: an array of strings](../enums.md#choosing-several-at-once-an-array-of-strings)
