---
type: reference
native: "androidx.recyclerview.widget.StaggeredGridLayoutManager#setReverseLayout"
---

# `StaggeredGridLayoutManager`: `reverseLayout` property

The **`reverseLayout`** property says whether the staggered grid lays out from the end backward: when laid out vertically, item 0 is at the bottom, and the later items are arranged upward.

## Value

A boolean.

- Readable: yes.
- Writable: yes. It can be written at any time, and what you read back is the value you wrote. The value is converted by truthiness when written.
- Default: `false`.
- `false`: when laid out vertically, from top to bottom.
- `true`: when laid out vertically, from bottom to top.
- When the list using it is in an activity, a change immediately lays it out again.

### Invalid values

No error. Any value is converted by truthiness.

## Examples

```js
const lm = new StaggeredGridLayoutManager({ spanCount: 2, reverseLayout: true });
console.log(lm.reverseLayout);
```

**Result**: The console prints `true`.

## Corresponding Android API

`StaggeredGridLayoutManager.setReverseLayout(boolean)` and `getReverseLayout()`.

## See also

- [`orientation`](orientation.md)
