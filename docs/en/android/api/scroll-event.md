---
type: reference
native: android.view.View.OnScrollChangeListener
---

# `ScrollEvent`

**`ScrollEvent`** is the synchronous event object dispatched when a view's scroll position changes. The `scroll` event on [`View`](view.md), [`ScrollView`](scroll-view.md), [`HorizontalScrollView`](horizontal-scroll-view.md), and [`RecyclerView`](recycler-view.md) uses this class.

All scroll coordinates are in native physical pixels (`px`). The event is not cancelable.

**Inheritance**: [`Event`](event.md) → `ScrollEvent`

## Constructor

```js
new ScrollEvent(type, init?)
```

- `type`: `string`, event type name (typically `'scroll'`).
- `init`: optional object supporting `EventInit` fields plus `scrollX`, `scrollY`, `oldScrollX`, and `oldScrollY` (each defaults to `0`).

## Instance properties

Also inherits properties from [`Event`](event.md). All fields below are read-only:

| Property | Description |
| --- | --- |
| `scrollX` <small>read-only</small> | Current horizontal scroll offset (`px`) |
| `scrollY` <small>read-only</small> | Current vertical scroll offset (`px`) |
| `oldScrollX` <small>read-only</small> | Previous horizontal scroll offset (`px`) |
| `oldScrollY` <small>read-only</small> | Previous vertical scroll offset (`px`) |

## Examples

```js
scrollView.addEventListener('scroll', (e) => {
  const dy = e.scrollY - e.oldScrollY;
  console.log('scrollY:', e.scrollY, 'deltaY:', dy);
});
```

## Corresponding Android API

Maps to `View.OnScrollChangeListener#onScrollChange` and `RecyclerView.OnScrollListener#onScrolled`.

## See also

- [`View`](view.md)
- [`ScrollView`](scroll-view.md)
- [`HorizontalScrollView`](horizontal-scroll-view.md)
- [`RecyclerView`](recycler-view.md)
