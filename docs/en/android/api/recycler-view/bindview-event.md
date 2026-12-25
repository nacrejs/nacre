---
type: reference
native: "androidx.recyclerview.widget.RecyclerView.Adapter#onBindViewHolder"
---

# `RecyclerView`: `bindview` event

The **`bindview`** event is dispatched when the list needs to show an item in a row. The listener uses the `id` the event carries to set the item's content on the row.

## Syntax

```
list.addEventListener('bindview', (event) => { })
```

## Event object

[`RecyclerViewBindEvent`](../recycler-view-bind-event.md), which carries four fields besides `type` and `target`, all read-only:

**[`view`](../recycler-view-bind-event/view.md)**

The row to fill: a view created in an earlier [`createview`](createview-event.md).

**[`id`](../recycler-view-bind-event/id.md)**

The id of the item to show, a string or an integer, the same as what was written in [`items`](items.md).

**[`position`](../recycler-view-bind-event/position.md)**

The index of this item in `items`, an integer.

**[`viewType`](../recycler-view-bind-event/viewtype.md)**

The kind of this item, a string.

- It can't be canceled: `cancelable` is `false`.

## When it is dispatched

- It is dispatched immediately: the system pauses layout and waits for the listener to finish before continuing.
- It is dispatched once right after a row has just been created.
- When a row scrolls off screen and is then used to show another item of the same kind, it is dispatched again; `view` is the same row, and `id` is now the new item. So the listener must set everything this item shows.
- It is dispatched when an item newly added to [`items`](items.md) is shown. It isn't dispatched for an item that moved: its existing row moves along with it.
- When [`rebindItems()`](rebinditems.md) is called, it is dispatched once more for those items, on the rows they are in now.
- It isn't dispatched for the empty items for which `createview` gave no view.

Don't rely on `position` to show things that change with additions and removals, such as "which item this is" on a row: when an item moves, its row isn't dispatched `bindview` again, so the row still shows the old `position`. To show the position, refill with `rebindItems()` after a move.

You can write `items` in the listener: the system waits until this pass of layout finishes and then updates by the new content.

## Examples

```js
/** @type {Map<string, { name: string, done: boolean }>} */
const todos = new Map([
  ['t1', { name: 'Buy milk', done: false }],
  ['t2', { name: 'Pay the electric bill', done: true }],
]);

const list = new RecyclerView();
list.layoutManager = new LinearLayoutManager();
list.items = [...todos.keys()];
list.addEventListener('createview', (e) => {
  const cell = new TextView();
  cell.layout = { width: 'matchParent', height: 48 };
  e.view = cell;
});
list.addEventListener('bindview', (e) => {
  const todo = todos.get(String(e.id));
  if (!(e.view instanceof TextView) || todo === undefined) return;
  e.view.text = todo.name;
  e.view.isStrikeThruText = todo.done;
});
```

**Effect**: After the list is put in an activity, two items are shown, and "Pay the electric bill" has a strikethrough. `isStrikeThruText` is set every time: when a row is reused, the strikethrough left by the previous item is cleared.

## Corresponding Android API

`RecyclerView.Adapter.onBindViewHolder(ViewHolder holder, int position)`. The row is `e.view`, with no need to take it out of a `ViewHolder`. The event carries the item's `id` directly, so you don't use `position` to look it up in your own array.

## See also

- [`createview`](createview-event.md): create a row
- [`rebindItems()`](rebinditems.md): the content changed; fill again
- [`RecyclerViewBindEvent`](../recycler-view-bind-event.md)
