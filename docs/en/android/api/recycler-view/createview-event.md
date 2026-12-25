---
type: reference
native: "androidx.recyclerview.widget.RecyclerView.Adapter#onCreateViewHolder"
---

# `RecyclerView`: `createview` event

The **`createview`** event is dispatched when the list needs a new row. The listener creates a view and writes it to the event object's `view`, and that view becomes a row of the list.

## Syntax

```
list.addEventListener('createview', (event) => { })
```

## Event object

[`RecyclerViewCreateEvent`](../recycler-view-create-event.md), which carries two fields besides `type` and `target`:

**[`viewType`](../recycler-view-create-event/viewtype.md)**

A string: which kind of row is wanted. It is the `viewType` of that item in [`items`](items.md), and `'default'` for an item written as just an id. Read-only.

**[`view`](../recycler-view-create-event/view.md)**

The row. It starts as `null`, and the listener writes the view it created. Writable; what is written must be a free view: one with no parent view that is also not an activity's `contentView`.

- It can't be canceled: `cancelable` is `false`.

## When it is dispatched

- It is dispatched when the list is in an activity and needs to show an item but has no idle row of the same kind. It is dispatched as many times as there are items on the first screen; after that, scrolling mostly reuses existing rows and only occasionally needs a new one.
- It is dispatched immediately: the system pauses layout and waits for the listener to finish before continuing. For each row created, the system then dispatches a [`bindview`](bindview-event.md) for it right away, so the order is create one, fill one, create one, fill one.
- The view the listener writes becomes a row of the list: its [`parent`](../view/parent.md) is the list, and it goes into and out of the activity along with the list. The list holds on to it until the system no longer uses it (see [`RecyclerView`](../recycler-view.md#rows-create-bind-reuse)).
- The row's width, height, and margins are written on its own [`layout`](../view/layout.md), either in the listener or afterward. In `layout`, only `width`, `height`, and `margin` have an effect on a row. In a vertical `LinearLayoutManager`, when no width and height are written, the row's width and height both follow its content.
- If the listener doesn't write `view`, or writes it and then puts that view somewhere else: the console prints a warning, the item is empty, `bindview` isn't dispatched, and `viewAt()` reads `null`. For example:

  ```
  [Nacre] createview: no view was given for view type "empty"; the item is left empty
  ```

- If `view` is written with something that isn't a view, it throws `TypeError`: `Failed to set the 'view' property on 'RecyclerViewCreateEvent': the value is not of type 'View'.`
- If `view` is written with a view that already has a parent (including a row the list already has), it throws a `DOMException` named `HierarchyRequestError`: `Failed to set the 'view' property on 'RecyclerViewCreateEvent': the view already has a parent`.
- When the list moves to a different activity, the rows that were already created are used first, and the event is dispatched only when they aren't enough.

## Examples

```js
const list = new RecyclerView();
list.layoutManager = new LinearLayoutManager();
list.items = [{ id: 'h1', viewType: 'header' }, 'a', 'b', { id: 'h2', viewType: 'header' }, 'c'];

list.addEventListener('createview', (e) => {
  const cell = new TextView();
  if (e.viewType === 'header') {
    cell.textSize = 13;
    cell.textColor = '#888888';
    cell.layout = { width: 'matchParent', height: 32 };
  } else {
    cell.textSize = 16;
    cell.layout = { width: 'matchParent', height: 56 };
  }
  e.view = cell;
});
list.addEventListener('bindview', (e) => {
  if (e.view instanceof TextView) e.view.text = String(e.id);
});
```

**Effect**: After the list is put in an activity, `h1` and `h2` are shown in rows that are 32 dp tall with small gray text, and `a`, `b`, and `c` are shown in rows that are 56 dp tall. The two kinds of rows are reused separately, and a header's row is never used to show an ordinary item.

```js
/** @type {WeakMap<View, { title: TextView, price: TextView }>} */
const parts = new WeakMap();
const list = new RecyclerView();

list.addEventListener('createview', (e) => {
  const row = new LinearLayout();
  row.orientation = 'horizontal';
  row.layout = { width: 'matchParent', height: 64 };
  const title = new TextView();
  title.layout = { width: 0, weight: 1 };
  const price = new TextView();
  row.addView(title);
  row.addView(price);
  parts.set(row, { title, price });
  e.view = row;
});
list.addEventListener('bindview', (e) => {
  const p = e.view === null ? undefined : parts.get(e.view);
  if (p === undefined) return;
  p.title.text = 'Product ' + String(e.id);
  p.price.text = '¥ 99';
});
```

**Effect**: Each row is one line, with the name on the left and the price on the right. The child views are created only once, when the row is created, and are recorded in `parts`; when filling a row, only the text is changed.

## Corresponding Android API

`RecyclerView.Adapter.onCreateViewHolder(ViewGroup parent, int viewType)`. You don't return a `ViewHolder`: write the view to `e.view`. `viewType` is the string written in `items`, not an integer. There is no `LayoutInflater` to call and no `LayoutParams` to set: the row's size is written on its `layout`.

## See also

- [`bindview`](bindview-event.md): fill an item into a row
- [`RecyclerViewCreateEvent`](../recycler-view-create-event.md)
- [Making a list](../../guides/lists.md)
