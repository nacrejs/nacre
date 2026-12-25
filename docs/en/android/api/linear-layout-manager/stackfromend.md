---
type: reference
native: "androidx.recyclerview.widget.LinearLayoutManager#setStackFromEnd"
---

# `LinearLayoutManager`: `stackFromEnd` property

The **`stackFromEnd`** property says whether to fill from the end of the list: the order of the items doesn't change, but when the content is shorter than one screen, the items are placed against the end of the list, and the empty space is at the front.

## Value

A boolean.

- Readable: yes.
- Writable: yes. It can be written at any time, and what you read back is the value you wrote. The value is converted by truthiness when written.
- Default: `false`.
- `false`: items start at the beginning of the list, and when the content is shorter than one screen the empty space is at the back.
- `true`: items are placed against the end of the list, and when the content is shorter than one screen the empty space is at the front. Lists where new messages go at the bottom, such as a chat screen, use it.
- When the list using it is in an activity, a change immediately lays it out again.

### Invalid values

No error on `LinearLayoutManager`: any value is converted by truthiness. On the subclass [`GridLayoutManager`](../grid-layout-manager.md), `stackFromEnd` cannot be enabled: passing `stackFromEnd: true` to `new GridLayoutManager()` throws `TypeError`, and assigning `true` to the `stackFromEnd` property logs a warning and keeps it `false` (use [`reverseLayout`](reverselayout.md) instead).

## Examples

```js
const lm = new LinearLayoutManager({ stackFromEnd: true });
console.log(lm.stackFromEnd);
```

**Result**: The console prints `true`. After a list that uses it is put in an activity, with only two or three messages, they sit at the bottom of the list.

## Corresponding Android API

`LinearLayoutManager.setStackFromEnd(boolean)` and `getStackFromEnd()`.

## See also

- [`reverseLayout`](reverselayout.md): lay out from the end backward, with the order reversed too
