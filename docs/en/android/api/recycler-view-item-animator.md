---
type: reference
native: androidx.recyclerview.widget.SimpleItemAnimator
status: partial
---

# `RecyclerViewItemAnimator`

**`RecyclerViewItemAnimator`** is a JS callback-driven custom item animator that shares [`RecyclerView`](recycler-view.md)'s [`itemAnimator`](recycler-view/itemanimator.md) slot alongside [`DefaultItemAnimator`](default-item-animator.md). When items are added, removed, moved, or change `viewType`, the system dispatches `add`, `remove`, `move`, or `change` callbacks synchronously so JS can animate cells using `view.animate()` (returning a `Promise`) or by calling `finish()`.

It can be constructed while free and shared across multiple lists.

**Inheritance**: no parent class.

## Constructor

`new RecyclerViewItemAnimator(options?)`

- `options`: optional object containing `addDuration`, `removeDuration`, `moveDuration`, `changeDuration`, `supportsChangeAnimations`, `add`, `remove`, `move`, and `change`. `null` or omitted is treated as an empty object; non-objects throw `TypeError`.

## Instance properties

| Property | Description |
| --- | --- |
| `addDuration` | Duration for add animations in ms, defaults to `120` |
| `removeDuration` | Duration for remove animations in ms, defaults to `120` |
| `moveDuration` | Duration for move animations in ms, defaults to `250` |
| `changeDuration` | Duration for change animations in ms, defaults to `250` |
| `supportsChangeAnimations` | Whether `change` animations are dispatched when `viewType` changes, defaults to `true` |
| `add` | Callback for item additions, or `null` |
| `remove` | Callback for item removals, or `null` |
| `move` | Callback for item moves, or `null` |
| `change` | Callback for item changes, or `null` |
| `isRunning` <small>read-only</small> | Whether any attached list using this animator currently has running item animations |

### Callback context

Each callback receives a context object with positions and deltas in dp and durations in ms:

- `add(ctx)` / `remove(ctx)`: `{ view, id, viewType, duration, signal, finish }`.
- `move(ctx)`: `{ view, id, viewType, fromX, fromY, toX, toY, deltaX, deltaY, duration, signal, finish }`.
- `change(ctx)`: `{ oldView, newView, id, oldViewType, newViewType, fromX, fromY, toX, toY, deltaX, deltaY, duration, signal, finish }`.

`signal` is an `AbortSignal` that aborts immediately if `endAnimation()` or `endAnimations()` cancels the animation. Returning a `Promise` automatically finishes the item animation when settled, or you can call `finish()` synchronously or asynchronously. Stale `Promise` settlements or `finish()` calls after cancellation are safely ignored.

## Instance methods

| Method | Description |
| --- | --- |
| `endAnimation(view)` | Cancels any running animation on `view`, resets its transform and alpha properties, and notifies the list |
| `endAnimations()` | Cancels all running item animations across attached lists using this animator |

## Examples

```js
const list = new RecyclerView();
list.layoutManager = new LinearLayoutManager();

list.itemAnimator = new RecyclerViewItemAnimator({
  addDuration: 200,
  moveDuration: 250,
  add({ view, duration, signal }) {
    view.alpha = 0;
    view.translationY = 16;
    return view.animate({ alpha: 1, translationY: 0 }, { duration, signal });
  },
  move({ view, deltaX, deltaY, duration, signal }) {
    view.translationX = -deltaX;
    view.translationY = -deltaY;
    return view.animate({ translationX: 0, translationY: 0 }, { duration, signal });
  },
});
```

**Effect**: Added items slide up from 16 dp and fade in, while displaced items smoothly translate to their new positions; calling `endAnimation()` or `endAnimations()` aborts in-flight animations and resets view properties.

## Corresponding Android API

| Java | JS |
| --- | --- |
| `SimpleItemAnimator` | `new RecyclerViewItemAnimator(options)` |
| `animator.isRunning()` | `animator.isRunning` |
| `animator.endAnimation(holder)` | `animator.endAnimation(view)` |
| `animator.endAnimations()` | `animator.endAnimations()` |

## See also

- [`DefaultItemAnimator`](default-item-animator.md): built-in fade and move animations
- [`itemAnimator`](recycler-view/itemanimator.md): assign an animator to a list
- [`RecyclerView`](recycler-view.md): the list view
