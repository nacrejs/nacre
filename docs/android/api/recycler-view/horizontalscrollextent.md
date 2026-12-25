---
type: reference
native: "androidx.recyclerview.widget.RecyclerView#computeHorizontalScrollExtent"
---

# `RecyclerView`：`horizontalScrollExtent` 只读属性

**`horizontalScrollExtent`** 只读属性是列表横着看得见的长度，单位是 [dp](../units.md)。

## 值

数，或者 `null`。

- 可读：是。
- 可写：否。给它赋值抛 `TypeError`。
- 视图自由时是 `null`。
- 内容比列表宽时，它比 [`horizontalScrollRange`](horizontalscrollrange.md) 小，两者的比就是滚动条的滑块占整条的比例。
- 格子宽窄不一时，它是按排出来的那几格估的。
- 没有变化的事件。列表的大小变了时派发 [`layoutchange`](../view/layoutchange-event.md)，在它的监听器里重新读。

## 示例

```js
const strip = new RecyclerView();
strip.layoutManager = new LinearLayoutManager({ orientation: 'horizontal' });
strip.addEventListener('layoutchange', () => {
  const range = strip.horizontalScrollRange;
  const extent = strip.horizontalScrollExtent;
  if (range === null || extent === null) return;
  console.log(range > extent ? '能横着滚' : '一屏放得下');
});
```

**效果**：列表放进页面、排版之后，内容比列表宽时控制台输出 `能横着滚`。

## 对应的 Android API

`RecyclerView.computeHorizontalScrollExtent()`。Java 返回像素，这里换成了 dp。

## 参见

- [`horizontalScrollOffset`](horizontalscrolloffset.md)、[`horizontalScrollRange`](horizontalscrollrange.md)
