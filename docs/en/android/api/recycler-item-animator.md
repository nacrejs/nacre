---
type: reference
native: androidx.recyclerview.widget.RecyclerView.ItemAnimator
---

# `RecyclerItemAnimator`

**`RecyclerItemAnimator`** is the abstract base class for [`RecyclerView`](recycler-view.md) item animators, exposing add/remove/move/change animation durations, running status, and `endAnimations()`.

`RecyclerItemAnimator` cannot be constructed directly; instantiate a concrete subclass such as [`DefaultItemAnimator`](default-item-animator.md).

## Constructor

Not directly constructable. Calling `new RecyclerItemAnimator()` throws a `TypeError`.

## Instance properties

| Property | Description |
| --- | --- |
| `addDuration` | Duration in ms for item add animations (non-negative integer; negative throws `RangeError`, non-integer throws `TypeError`) |
| `removeDuration` | Duration in ms for item remove animations (non-negative integer; negative throws `RangeError`, non-integer throws `TypeError`) |
| `moveDuration` | Duration in ms for item move animations (non-negative integer; negative throws `RangeError`, non-integer throws `TypeError`) |
| `changeDuration` | Duration in ms for item change animations (non-negative integer; negative throws `RangeError`, non-integer throws `TypeError`) |
| `isRunning` <small>read-only</small> | Whether any item animation is currently running |

## Instance methods

| Method | Description |
| --- | --- |
| `endAnimations()` | Immediately finishes all active item animations |

## Corresponding Android API

`androidx.recyclerview.widget.RecyclerView.ItemAnimator`.

## See also

- [`DefaultItemAnimator`](default-item-animator.md)
- [`RecyclerView`](recycler-view.md)
