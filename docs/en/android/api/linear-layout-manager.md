---
type: reference
native: androidx.recyclerview.widget.LinearLayoutManager
---

# `LinearLayoutManager`

**`LinearLayoutManager`** is the single-column or single-row linear layout manager for [`RecyclerView`](recycler-view.md), arranging items sequentially vertically or horizontally.

**Inheritance**: [`RecyclerLayoutManager`](recycler-layout-manager.md) → `LinearLayoutManager`

## Constructor

```js
new LinearLayoutManager(activity, orientation?, reverseLayout?)
```

- `activity`: [`Activity`](activity.md). Required.
- `orientation`: optional `'vertical'` (default) or `'horizontal'`; invalid strings throw `TypeError`.
- `reverseLayout`: optional `boolean` (default `false`) to reverse layout direction.

## Instance properties

| Property | Description |
| --- | --- |
| `orientation` | Layout orientation: `'vertical'` or `'horizontal'` |
| `reverseLayout` | Whether items are laid out in reverse order |
| `stackFromEnd` | Whether content aligns to the end when shorter than the viewport |

## Instance methods

| Method | Description |
| --- | --- |
| `findFirstVisibleItemPosition()` | Returns the adapter position of the first partially visible item, or `-1` |
| `findFirstCompletelyVisibleItemPosition()` | Returns the adapter position of the first fully visible item, or `-1` |
| `findLastVisibleItemPosition()` | Returns the adapter position of the last partially visible item, or `-1` |
| `findLastCompletelyVisibleItemPosition()` | Returns the adapter position of the last fully visible item, or `-1` |
| `scrollToPositionWithOffset(position, offset)` | Scrolls `position` so its leading edge sits `offset` (`px`) from the container start |

## Examples

```js
const llm = new LinearLayoutManager(activity, 'vertical', false);
recyclerView.layoutManager = llm;

const first = llm.findFirstVisibleItemPosition();
const last = llm.findLastVisibleItemPosition();
llm.scrollToPositionWithOffset(10, 32);
```

## Corresponding Android API

`androidx.recyclerview.widget.LinearLayoutManager`.

## See also

- [`RecyclerLayoutManager`](recycler-layout-manager.md)
- [`GridLayoutManager`](grid-layout-manager.md)
- [`RecyclerView`](recycler-view.md)
- [Building a list](../guides/lists.md)
