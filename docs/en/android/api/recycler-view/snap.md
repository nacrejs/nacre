---
type: reference
native: "androidx.recyclerview.widget.SnapHelper#attachToRecyclerView"
---

# `RecyclerView`: `snap` property

The **`snap`** property says where the list stops after the finger lifts or flicks.

## Value

One of these strings:

| Value | Effect |
| --- | --- |
| `'none'` | Stops wherever it scrolled to |
| `'center'` | When it stops, the center of the item closest to the list's center line is aligned with the list's center line |
| `'page'` | Flips only one item at a time. When the rows are as big as the list, this is flipping page by page, and when it stops that page exactly fills the list |

- Readable: yes.
- Writable: yes. It can be written while the view is free.
- Default: `'none'`.
- The list's center line is counted from inside the padding.
- Which item it stopped at: when [`scrollstatechange`](scrollstatechange-event.md) reports that `scrollState` became `'idle'`, read [`snapPosition`](snapposition.md).
- When it stops after scrolling by code (`smoothScrollBy()`), it aligns the same way.

Measured on a Pixel 6 (Android 17):

- `'page'`, a horizontal list with each row as wide as the screen: a short quick flick to the left flips to the next page and aligns; scrolling 30% of a page with an animation and letting go springs back to this page; scrolling 70% of a page and letting go stops at the next page. One quick flick flips only one page.
- `'center'`, a vertical list with rows 64 dp tall: after scrolling 340 dp and stopping, one row's center differs from the list's center by less than 1 dp.
- After changing back to `'none'`, it stops wherever it scrolled to.

### Invalid values

Writing a name that isn't in the table: no exception is thrown, the console prints a warning listing all the available names, and the value stays unchanged. For example:

```
[Nacre] snap has no value "pager"; expected one of: none / center / page, ignored
```

## Examples

```js
const pager = new RecyclerView();
pager.layoutManager = new LinearLayoutManager({ orientation: 'horizontal' });
pager.snap = 'page';
pager.items = ['p1', 'p2', 'p3'];
pager.addEventListener('createview', (e) => {
  const page = new TextView();
  page.layout = { width: 'matchParent', height: 'matchParent' };
  e.view = page;
});
pager.addEventListener('bindview', (e) => {
  if (e.view instanceof TextView) e.view.text = String(e.id);
});
pager.addEventListener('scrollstatechange', () => {
  if (pager.scrollState === 'idle') console.log('page', pager.snapPosition);
});
```

**Effect**: After the list is put in an activity, three pages are laid out horizontally, each as big as the list. Flicking left or right flips one page, and when it stops the console prints which page it is now on, for example `page 1`.

## Corresponding Android API

`new LinearSnapHelper().attachToRecyclerView(rv)` corresponds to `'center'`, `new PagerSnapHelper().attachToRecyclerView(rv)` corresponds to `'page'`, and `attachToRecyclerView(null)` corresponds to `'none'`. How it stops is a state on the list, and no `SnapHelper` object is created separately.

## See also

- [`snapPosition`](snapposition.md): which item it stopped at
- [Making a list](../../guides/lists.md#page-horizontally)
