---
type: reference
native: "androidx.recyclerview.widget.RecyclerView#setItemAnimator"
---

# `RecyclerView`: `itemAnimator` property

The **`itemAnimator`** property is the animation the list uses when items are added, removed, or moved.

## Value

A [`DefaultItemAnimator`](../default-item-animator.md), a [`RecyclerViewItemAnimator`](../recycler-view-item-animator.md), or `null`.

- Readable: yes.
- Writable: yes. It can be written while the view is free. `undefined` is the same as `null`.
- Default: a `DefaultItemAnimator` of this list's own, with all the durations at their defaults. It is created on the first read, and every later read returns the same one.
- Writing `null`: there is no animation when items are added, removed, or moved, and the items appear directly at their new positions.
- One `DefaultItemAnimator` can be used by several lists at once. When you change its durations, every list that uses it follows the new durations.
- What the animation looks like: an added item fades in, and the other items move to their new positions. This was seen on a Pixel 6 (Android 17) with the durations set to 5 times.

### Invalid values

Not a `DefaultItemAnimator` or `RecyclerViewItemAnimator` (for example a plain object): throws `TypeError`, `Failed to set the 'itemAnimator' property on 'RecyclerView': the value is not a DefaultItemAnimator or RecyclerViewItemAnimator.`. The value doesn't change.

## Examples

```js
const list = new RecyclerView();
const slow = new DefaultItemAnimator();
slow.addDuration = 400;
slow.moveDuration = 400;
list.itemAnimator = slow;
```

**Effect**: After the list is put in an activity, an added item fades in over 400 milliseconds, and a moved item moves to its new position over 400 milliseconds.

```js
const list = new RecyclerView();
console.log(list.itemAnimator === list.itemAnimator, list.itemAnimator?.moveDuration);
list.itemAnimator = null;
console.log(list.itemAnimator);
```

**Result**: The console first prints `true 250` and then `null`.

## Corresponding Android API

`RecyclerView.setItemAnimator()` and `getItemAnimator()`. A Java list comes with a `DefaultItemAnimator` by default, and so does one in JS: what you read is the list's own one.

## See also

- [`DefaultItemAnimator`](../default-item-animator.md): the durations and the animation when content changes
- [`RecyclerViewItemAnimator`](../recycler-view-item-animator.md): custom JS-driven item animations
- [`items`](items.md): adding, removing, and moving items
