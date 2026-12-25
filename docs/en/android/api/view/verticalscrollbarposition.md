---
type: reference
native: "android.view.View#setVerticalScrollbarPosition"
---

# `View`: `verticalScrollbarPosition` property

The **`verticalScrollbarPosition`** property decides whether the vertical scroll bar is on the left or the right of the view.

## Value

One of these strings:

| Value | Meaning |
| --- | --- |
| `'default'` | Decided by the view's layout direction (laid out left to right or right to left) |
| `'left'` | The left side |
| `'right'` | The right side |

- Readable: yes.
- Writable: yes. It can be written while the view is free.
- Default: `'default'`.

### Invalid values

A string other than those above: the value doesn't change, and the console prints a warning:

```
[Nacre] verticalScrollbarPosition has no value "middle"; expected one of: default / left / right, ignored
```

## Examples

```js
const scroller = new ScrollView();
scroller.verticalScrollbarPosition = 'left';
```

**Effect**: After `scroller` is put in an activity and its scroll bar is turned on, the vertical scroll bar is on the left.

## Corresponding Android API

`View.setVerticalScrollbarPosition(int)` and `getVerticalScrollbarPosition()`. Java's constants are written as strings: `SCROLLBAR_POSITION_DEFAULT` is `'default'`, `SCROLLBAR_POSITION_LEFT` is `'left'`, and `SCROLLBAR_POSITION_RIGHT` is `'right'`.

## See also

- [`isVerticalScrollBarEnabled`](isverticalscrollbarenabled.md)
- [Enums](../enums.md)
