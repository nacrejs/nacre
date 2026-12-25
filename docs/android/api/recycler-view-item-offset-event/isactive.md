---
type: reference
native: "androidx.recyclerview.widget.ItemTouchHelper.Callback#onChildDraw"
---

# `RecyclerViewItemOffsetEvent`：`isActive` 属性

**`isActive`** 只读属性表示这一帧手指还按没按着。

## 值

布尔值。

- 只读。给它赋值抛 `TypeError`。
- `true`：手指还按在屏幕上，格子跟着手指走。
- `false`：手指已经松开，格子在做松手后的动画。在 Pixel 6（Android 17）上，长按拖动一项再松手，先收到 `isActive` 是 `true` 的 `itemdragmove`，松手后格子落到新位置的动画里收到的是 `false`。划动时没划够弹回原位、划走时滑出屏幕的动画里也是 `false`。
- 用 [`new`](constructor.md) 创建时没给，是 `false`。

## 示例

```js
const list = new RecyclerView();
list.layoutManager = new LinearLayoutManager();
list.items = ['a', 'b', 'c'];
list.swipeDirections = ['left', 'right'];
list.addEventListener('itemswipemove', (e) => {
  if (!e.isActive) return;
  console.log('手指还按着，离原位', e.dx, 'dp');
});
```

**效果**：格子在 `createview` 里建好、列表放进页面后，左右划一项时，只在手指按着的那些帧输出；松手后的动画里不输出。

## 对应的 Android API

`ItemTouchHelper.Callback.onChildDraw()` 的参数 `isCurrentlyActive`。

## 参见

- [`dx`](dx.md)、[`dy`](dy.md)
- [`RecyclerViewItemOffsetEvent`](../recycler-view-item-offset-event.md)
