---
type: reference
native: "androidx.recyclerview.widget.RecyclerView.Adapter#onBindViewHolder"
---

# `RecyclerViewBindEvent`：`position` 属性

**`position`** 只读属性是要显示的那一项在 [`items`](../recycler-view/items.md) 里的下标。

## 值

整数，0 或更大。

- 只读。给它赋值抛 `TypeError`。
- 列表派发 `bindview` 时，是这一项在派发这一刻的 `items` 里的下标。第一项是 0。
- 这个数只在派发的这一刻对。之后增删、挪动了项，格子不会因此重新派发 `bindview`，写在格子上的 `position` 就过时了。要知道一个格子现在显示的是第几项，调 [`positionOf()`](../recycler-view/positionof.md)。
- 用 [`new`](constructor.md) 创建时没给，是 `0`。

## 示例

```js
const list = new RecyclerView();
list.layoutManager = new LinearLayoutManager();
list.items = ['a', 'b', 'c'];
list.addEventListener('bindview', (e) => {
  if (!(e.view instanceof TextView)) return;
  e.view.text = String(e.id);
  e.view.background = new ColorDrawable(e.position % 2 === 0 ? '#ffffff' : '#f5f5f5');
});
```

**效果**：`createview` 里建的格子是 `TextView`、列表放进页面后，`a`、`c` 是白底，`b` 是浅灰底。之后删掉或插入项时，已经在屏幕上的格子不重新填，底色会错开；要保持隔行变色，增删之后对后面的项调 [`rebindItems()`](../recycler-view/rebinditems.md)。

## 对应的 Android API

`Adapter.onBindViewHolder(ViewHolder holder, int position)` 的参数 `position`。

## 参见

- [`RecyclerViewBindEvent`](../recycler-view-bind-event.md)
- [`positionOf()`](../recycler-view/positionof.md)：格子现在显示的是第几项
- [`id`](id.md)：按 id 找数据
