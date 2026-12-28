---
type: reference
native: androidx.recyclerview.widget.RecyclerView.OnScrollListener
---

# `ScrollStateEvent`

**`ScrollStateEvent`** is the synchronous event object dispatched when a [`RecyclerView`](recycler-view.md)'s scroll state changes (`scrollstatechange`).

**Inheritance**: [`Event`](event.md) → `ScrollStateEvent`

## Constructor

```js
new ScrollStateEvent(type, init?)
```

- `type`: `string`, event type name (typically `'scrollstatechange'`).
- `init`: optional object supporting `EventInit` fields plus `state` (`'idle'`, `'dragging'`, or `'settling'`, default `'idle'`).

## Instance properties

Also inherits properties from [`Event`](event.md). The property below is read-only:

| Property | Description |
| --- | --- |
| `state` <small>read-only</small> | Scroll state: `'idle'`, `'dragging'`, or `'settling'` |

## Examples

```js
recyclerView.addEventListener('scrollstatechange', (e) => {
  if (e.state === 'idle') {
    console.log('Scroll settled at', recyclerView.computeVerticalScrollOffset());
  }
});
```

## Corresponding Android API

Maps to `RecyclerView.OnScrollListener#onScrollStateChanged`.

## See also

- [`RecyclerView`](recycler-view.md)
- [`ScrollEvent`](scroll-event.md)
- [`Event`](event.md)
