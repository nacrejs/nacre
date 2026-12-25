---
type: reference
native: "androidx.recyclerview.widget.LinearLayoutManager#setReverseLayout"
---

# `LinearLayoutManager`: `reverseLayout` property

The **`reverseLayout`** property says whether to lay out from the end backward: when laid out vertically, item 0 is at the bottom, and the later items are arranged upward.

## Value

A boolean.

- Readable: yes.
- Writable: yes. It can be written at any time, and what you read back is the value you wrote. The value is converted by truthiness when written, for example `1` gives `true`.
- Default: `false`.
- `false`: when laid out vertically, item 0 is at the top and the rest follow downward; when laid out horizontally, item 0 is on the start side.
- `true`: when laid out vertically, item 0 is at the bottom and the rest follow upward. When laid out horizontally, item 0 is on the end side.
- When the list using it is in an activity, a change immediately lays it out again.

### Invalid values

No error. Any value is converted by truthiness.

## Examples

```js
const lm = new LinearLayoutManager();
const list = new RecyclerView();
list.layoutManager = lm;
list.items = ['a', 'b', 'c'];
lm.reverseLayout = true;
```

**Effect**: After the list is put in an activity, `a` is at the bottom of the list, `b` is above it, and `c` is above that.

## Corresponding Android API

`LinearLayoutManager.setReverseLayout(boolean)` and `getReverseLayout()`. You can also write it in options at construction: `new LinearLayoutManager({ reverseLayout: true })`.

## See also

- [`stackFromEnd`](stackfromend.md): when the content is shorter than one screen, place it against the end
- [`orientation`](orientation.md)
