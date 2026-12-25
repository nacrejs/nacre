---
type: reference
native: "androidx.recyclerview.widget.RecyclerView#computeVerticalScrollOffset"
---

# `RecyclerView`：`verticalScrollOffset` 只读属性

**`verticalScrollOffset`** 只读属性是列表竖着已经滚过了多远，单位是 [dp](../units.md)。它和 [`verticalScrollRange`](verticalscrollrange.md)、[`verticalScrollExtent`](verticalscrollextent.md) 一起用来画自己的滚动条。

## 值

数，或者 `null`。

- 可读：是。
- 可写：否。给它赋值抛 `TypeError`。
- 视图自由时是 `null`。
- 滚到最上面时是 `0`，往下滚变大。滚到底时等于 `verticalScrollRange - verticalScrollExtent`。
- 格子一样高时是准的。在 Pixel 6（Android 17）上，100 项、每项 64 dp 的列表，`scrollBy(0, 320)` 之后读到 `320`。
- 格子高矮不一时，它是按排出来的那几格估的，滚动时可能跳。怎么估由排列方式的 [`smoothScrollbarEnabled`](../linear-layout-manager/smoothscrollbarenabled.md) 决定。
- 横着的列表读 [`horizontalScrollOffset`](horizontalscrolloffset.md)。
- 没有变化的事件。滚动时派发 [`scroll`](scroll-event.md)，在它的监听器里重新读。

## 示例

```js
const list = new RecyclerView();
const thumb = new View();
list.addEventListener('scroll', () => {
  const offset = list.verticalScrollOffset;
  const range = list.verticalScrollRange;
  const extent = list.verticalScrollExtent;
  if (offset === null || range === null || extent === null || range <= extent) return;
  thumb.translationY = (offset / (range - extent)) * (extent - 40);
});
```

**效果**：列表和 `thumb` 放进页面后，每次滚动都把 `thumb` 挪到和滚动比例对应的位置，`40` 是 `thumb` 自己的高。

## 对应的 Android API

`RecyclerView.computeVerticalScrollOffset()`。Java 返回像素，这里换成了 dp。

## 参见

- [`verticalScrollRange`](verticalscrollrange.md)、[`verticalScrollExtent`](verticalscrollextent.md)
- [`RecyclerView`](../recycler-view.md#没有绝对的滚动位置)：列表为什么没有滚动位置
