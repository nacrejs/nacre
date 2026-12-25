---
type: reference
native: "androidx.recyclerview.widget.SnapHelper#findSnapView"
---

# `RecyclerView`: `snapPosition` read-only property

The **`snapPosition`** read-only property is the index in [`items`](items.md) of the item that [`snap`](snap.md) aligned the list to. A paging list uses it to know which page it is on.

## Value

An integer, or `null`.

- Readable: yes.
- Writable: no. Assigning to it throws `TypeError`.
- It is `null` while the view is free.
- It is `null` when `snap` is `'none'`, and also `null` when there are no items.
- When `snap` is `'page'`, it is the page that now fills the list; when it is `'center'`, it is the item whose center is closest to the list's center line.
- To know where it finally stopped, read it in [`scrollstatechange`](scrollstatechange-event.md) when [`scrollState`](scrollstate.md) becomes `'idle'`.

On a Pixel 6 (Android 17): a paging list read `0` when it had just been put in an activity; after a flick to the next page, it read `1` once stopped.

## Examples

```js
const gallery = new RecyclerView();
gallery.layoutManager = new LinearLayoutManager({ orientation: 'horizontal' });
gallery.snap = 'page';
gallery.items = ['g1', 'g2', 'g3', 'g4'];
const dots = new TextView();
gallery.addEventListener('scrollstatechange', () => {
  if (gallery.scrollState !== 'idle') return;
  const page = gallery.snapPosition;
  if (page !== null) dots.text = (page + 1) + ' / ' + gallery.items.length;
});
```

**Effect**: After `gallery` and `dots` are put in an activity and full-size rows are created in `createview`, each time a page flip stops, `dots` shows a page number such as "2 / 4".

## Corresponding Android API

`SnapHelper.findSnapView(layoutManager)` gets the row, and then `layoutManager.getPosition(view)` converts it to an index. In JS you read the index in one step, and it is `null` when there is none.

## See also

- [`snap`](snap.md): how it stops
- [`scrollstatechange`](scrollstatechange-event.md): when it stops
