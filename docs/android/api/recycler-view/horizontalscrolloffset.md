---
type: reference
native: "androidx.recyclerview.widget.RecyclerView#computeHorizontalScrollOffset"
---

# `RecyclerView`：`horizontalScrollOffset` 只读属性

**`horizontalScrollOffset`** 只读属性是横着的列表已经滚过了多远，单位是 [dp](../units.md)。它和 [`horizontalScrollRange`](horizontalscrollrange.md)、[`horizontalScrollExtent`](horizontalscrollextent.md) 一起用来画自己的滚动条或者页码指示。

## 值

数，或者 `null`。

- 可读：是。
- 可写：否。给它赋值抛 `TypeError`。
- 视图自由时是 `null`。
- 滚到起始的一边时是 `0`，往另一边滚变大。
- 格子一样宽时是准的；宽窄不一时是按排出来的那几格估的。
- 竖着的列表读 [`verticalScrollOffset`](verticalscrolloffset.md)。
- 没有变化的事件。滚动时派发 [`scroll`](scroll-event.md)，在它的监听器里重新读。

## 示例

```js
const strip = new RecyclerView();
strip.layoutManager = new LinearLayoutManager({ orientation: 'horizontal' });
strip.addEventListener('scroll', () => {
  const offset = strip.horizontalScrollOffset;
  const range = strip.horizontalScrollRange;
  const extent = strip.horizontalScrollExtent;
  if (offset === null || range === null || extent === null || range <= extent) return;
  console.log(Math.round((offset / (range - extent)) * 100) + '%');
});
```

**效果**：列表放进页面后，横着滚时控制台输出滚到了百分之几，滚到头是 `100%`。

## 对应的 Android API

`RecyclerView.computeHorizontalScrollOffset()`。Java 返回像素，这里换成了 dp。

## 参见

- [`horizontalScrollRange`](horizontalscrollrange.md)、[`horizontalScrollExtent`](horizontalscrollextent.md)
