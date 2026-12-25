---
type: reference
native: androidx.recyclerview.widget.DefaultItemAnimator
status: partial
---

# `DefaultItemAnimator`

**`DefaultItemAnimator`** represents the animations played when items in a list are added, removed, moved, or change kind, and the duration of each of these animations. Write it to a [`RecyclerView`](recycler-view.md)'s [`itemAnimator`](recycler-view/itemanimator.md) and the list plays its animations by it.

Every list starts with a `DefaultItemAnimator` of its own; read `list.itemAnimator` to get it and change its durations. When writing [`items`](recycler-view/items.md) changes the list's content, the system works out the additions, removals, and moves by id, and plays them with it:

| Change | Animation | Duration |
| --- | --- | --- |
| An added item | Fades in | [`addDuration`](default-item-animator/addduration.md) |
| A removed item | Fades out | [`removeDuration`](default-item-animator/removeduration.md) |
| An item whose position changed | Moves from the old position to the new one | [`moveDuration`](default-item-animator/moveduration.md) |
| An item whose id is unchanged but whose `viewType` changed | The old row and the new row cross-fade | [`changeDuration`](default-item-animator/changeduration.md) |

[`rebindItems()`](recycler-view/rebinditems.md) refills in the existing row and plays no animation.

It is not a view. The properties are plain JS state that can be read and written at any time, and what you read back is what you wrote. One `DefaultItemAnimator` can be used by several lists at once; when you change its properties, the lists that use it and are in an activity play with the new values immediately. It dispatches no events.

**Inheritance**: no parent class.

## Constructor

[`DefaultItemAnimator()`](default-item-animator/constructor.md)

Creates an animator with all the durations at their defaults.

## Instance properties

| Property | Description |
| --- | --- |
| [`addDuration`](default-item-animator/addduration.md) | How long an added item takes to fade in, in milliseconds |
| [`removeDuration`](default-item-animator/removeduration.md) | How long a removed item takes to fade out, in milliseconds |
| [`moveDuration`](default-item-animator/moveduration.md) | How long an item takes to move to its new position, in milliseconds |
| [`changeDuration`](default-item-animator/changeduration.md) | How long an item that changed kind takes to cross-fade, in milliseconds |
| [`supportsChangeAnimations`](default-item-animator/supportschangeanimations.md) | Whether an item that changed kind cross-fades |

## Examples

### Slowing down the list's own animations

```js
const list = new RecyclerView();
const animator = list.itemAnimator;
if (animator !== null) {
  animator.addDuration = 600;
  animator.removeDuration = 600;
  animator.moveDuration = 1250;
  animator.changeDuration = 1250;
}
```

**Effect**: All four durations are slowed to 5 times the default. On a Pixel 6 (Android 17), when an item is added to `items`, it fades in slowly over about a second, and the items below take a little over a second to finish moving one row.

### Several lists using the same animator

```js
const shared = new DefaultItemAnimator();
shared.moveDuration = 400;

const left = new RecyclerView();
const right = new RecyclerView();
left.itemAnimator = shared;
right.itemAnimator = shared;
console.log(left.itemAnimator === right.itemAnimator);
```

**Result**: The console prints `true`. After that, if you change `shared`'s durations, both lists play with the new durations.

### No animation

```js
const list = new RecyclerView();
list.itemAnimator = null;
```

**Effect**: When `items` changes, items appear directly at their new positions, without fading in or out and without moving.

## Corresponding Android API

| Java | JS |
| --- | --- |
| `new DefaultItemAnimator()` | `new DefaultItemAnimator()` |
| `rv.setItemAnimator(animator)` / `rv.setItemAnimator(null)` | `rv.itemAnimator = animator` / `rv.itemAnimator = null` |
| `animator.setAddDuration(300)` / `getAddDuration()` | `animator.addDuration = 300` / `animator.addDuration` |
| `animator.setSupportsChangeAnimations(false)` | `animator.supportsChangeAnimations = false` |

One `DefaultItemAnimator` can be written to the `itemAnimator` of several lists.

## See also

- [`itemAnimator`](recycler-view/itemanimator.md): hand an animator to a list
- [`items`](recycler-view/items.md): changing the content triggers these animations
- [Making a list](../guides/lists.md)
