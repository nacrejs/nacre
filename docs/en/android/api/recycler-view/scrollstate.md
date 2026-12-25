---
type: reference
native: "androidx.recyclerview.widget.RecyclerView#getScrollState"
---

# `RecyclerView`: `scrollState` read-only property

The **`scrollState`** read-only property says whether the list is currently idle, being scrolled by a finger dragging it, or still gliding after the finger let go.

## Value

One of these strings, or `null`:

| Value | Meaning |
| --- | --- |
| `'idle'` | Idle |
| `'dragging'` | A finger is pressed on the list and dragging it to scroll |
| `'settling'` | Still gliding after the finger lifted, or scrolling with an animation ([`smoothScrollToPosition()`](smoothscrolltoposition.md), [`smoothScrollBy()`](smoothscrollby.md)) |
| `null` | While the view is free |

- Readable: yes.
- Writable: no. Assigning to it throws `TypeError`.
- It is `null` while the view is free. After it is put in an activity, what you read is the system's state at that moment.
- When it changes, [`scrollstatechange`](scrollstatechange-event.md) is dispatched. The event arrives a little later, and what you read before the event arrives is already the new value.
- Right after calling [`stopScroll()`](stopscroll.md), you read `'idle'`.

## Examples

```js
const list = new RecyclerView();
console.log(list.scrollState);
list.addEventListener('scrollstatechange', () => {
  console.log(list.scrollState);
});
```

**Result**: The console first prints `null`. After the list is put in an activity, swiping a finger across it prints `dragging`, `settling`, `idle` in turn; scrolling with `smoothScrollToPosition()` prints `settling`, `idle`. With a finger swipe, the `settling` step exists only if there is still speed after the finger lets go.

## Corresponding Android API

`RecyclerView.getScrollState()`. Java's `SCROLL_STATE_IDLE`, `SCROLL_STATE_DRAGGING`, and `SCROLL_STATE_SETTLING` are written as `'idle'`, `'dragging'`, and `'settling'`.

## See also

- [`scrollstatechange`](scrollstatechange-event.md)
- [`stopScroll()`](stopscroll.md)
