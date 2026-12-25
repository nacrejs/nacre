---
type: reference
native: "androidx.recyclerview.widget.ItemTouchHelper.Callback#onChildDraw"
---

# `RecyclerViewItemOffsetEvent`：`dy` 属性

**`dy`** 只读属性是这一帧格子竖着离它的位置多远，单位是 [dp](../units.md)。

## 值

数，可以是小数和负数。

- 只读。给它赋值抛 `TypeError`。
- 往下是正数，往上是负数。
- 量的是离格子**现在的**位置多远，不是离开始拖的地方多远。拖着一项越过旁边那项时，这一项换到新位置上，`dy` 随之回落。所以一直往下拖，`dy` 也不会超过一格多：在 Pixel 6（Android 17）上，把 64 dp 高的一项往下拖过两格半，`dy` 一直在一格多一点以内。
- 没有取消这一帧时，系统按它平移格子，格子的 [`translationY`](../view/translationy.md) 跟着变。调了 `preventDefault()`，这一帧格子不平移。
- 只能横着划的列表上，`itemswipemove` 的 `dy` 是 0。
- 用 [`new`](constructor.md) 创建时没给，是 `0`。

## 示例

```js
const list = new RecyclerView();
list.layoutManager = new LinearLayoutManager();
list.items = ['a', 'b', 'c'];
list.dragDirections = ['up', 'down'];
list.addEventListener('itemdragmove', (e) => {
  if (e.view === null) return;
  e.view.scaleX = e.isActive ? 1.03 : 1;
  e.view.scaleY = e.isActive ? 1.03 : 1;
  console.log('离现在的位置', e.dy, 'dp');
});
```

**效果**：格子在 `createview` 里建好、列表放进页面后，拖着一项上下移动时，格子稍微放大，控制台每一帧输出它离现在位置的竖直距离；松手后的落位动画里格子恢复原来的大小。

## 对应的 Android API

`ItemTouchHelper.Callback.onChildDraw()` 的参数 `dY`。Java 是像素，这里换成了 dp。

## 参见

- [`dx`](dx.md)
- [`itemmove`](../recycler-view/itemmove-event.md)：越过旁边那项时换位置
- [`RecyclerViewItemOffsetEvent`](../recycler-view-item-offset-event.md)
