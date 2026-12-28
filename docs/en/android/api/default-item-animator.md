---
type: reference
native: androidx.recyclerview.widget.DefaultItemAnimator
---

# `DefaultItemAnimator`

**`DefaultItemAnimator`** is the standard item animator for [`RecyclerView`](recycler-view.md), animating item insertions, removals, moves, and changes with fades and translations.

**Inheritance**: [`RecyclerItemAnimator`](recycler-item-animator.md) → `DefaultItemAnimator`

## Constructor

```js
new DefaultItemAnimator()
```

## Instance properties

Also inherits `addDuration`, `removeDuration`, `moveDuration`, `changeDuration`, and `isRunning` from [`RecyclerItemAnimator`](recycler-item-animator.md).

| Property | Description |
| --- | --- |
| `supportsChangeAnimations` | Whether `notifyItemChanged()` animates item changes |

## Instance methods

Inherits `endAnimations()` from [`RecyclerItemAnimator`](recycler-item-animator.md).

## Examples

```js
const animator = new DefaultItemAnimator();
animator.addDuration = 150;
animator.removeDuration = 160;
animator.moveDuration = 200;
animator.changeDuration = 220;
animator.supportsChangeAnimations = false;

recyclerView.itemAnimator = animator;
```

## Corresponding Android API

`androidx.recyclerview.widget.DefaultItemAnimator`.

## See also

- [`RecyclerItemAnimator`](recycler-item-animator.md)
- [`RecyclerView`](recycler-view.md)
- [Building a list](../guides/lists.md)
