---
type: reference
native: "androidx.recyclerview.widget.ItemTouchHelper.Callback#onSwiped"
---

# `RecyclerViewItemDismissEvent`：`direction` 属性

**`direction`** 只读属性是用户把这一项往哪个方向划走的。

## 值

字符串，是 [`swipeDirections`](../recycler-view/swipedirections.md) 用的方向名字之一：

| 取值 | 含义 |
| --- | --- |
| `'left'` | 往左 |
| `'right'` | 往右 |
| `'up'` | 往上 |
| `'down'` | 往下 |
| `'start'` | 往起始的一边。从左往右写的语言里是左边 |
| `'end'` | 往结束的一边。从左往右写的语言里是右边 |

- 只读。给它赋值抛 `TypeError`。
- 列表派发 `itemdismiss` 时，是这一次划走的方向。在 Pixel 6（Android 17）上，往左划走报 `'left'`，往右划走报 `'right'`。
- 用 [`new`](constructor.md) 创建时必传，检查是上面六个方向名之一。

## 示例

```js
const list = new RecyclerView();
list.layoutManager = new LinearLayoutManager();
list.items = ['a', 'b', 'c'];
list.swipeDirections = ['left', 'right'];
/** @type {string[]} */
const archived = [];
list.addEventListener('itemdismiss', (e) => {
  if (e.direction === 'right') archived.push(String(e.id));
  console.log(e.direction === 'right' ? '归档' : '删除', e.id);
});
```

**效果**：格子在 `createview` 里建好、列表放进页面后，往右划走一项输出「归档」并记下它的 id，往左划走输出「删除」。两种情况运行时都把这一项从 `items` 里删掉。

## 对应的 Android API

`ItemTouchHelper.Callback.onSwiped(ViewHolder viewHolder, int direction)` 的参数 `direction`。`ItemTouchHelper.LEFT` 写成 `'left'`，其余同理。

## 参见

- [`swipeDirections`](../recycler-view/swipedirections.md)：能往哪几个方向划
- [`RecyclerViewItemDismissEvent`](../recycler-view-item-dismiss-event.md)
