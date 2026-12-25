---
type: reference
native: "androidx.recyclerview.widget.RecyclerView#computeHorizontalScrollRange"
---

# `RecyclerView`：`horizontalScrollRange` 只读属性

**`horizontalScrollRange`** 只读属性是列表的内容横着一共有多长，单位是 [dp](../units.md)。

## 值

数，或者 `null`。

- 可读：是。
- 可写：否。给它赋值抛 `TypeError`。
- 视图自由时是 `null`。
- 横着的列表上大于 0；竖着的列表上是 `0`。
- 格子一样宽时是准的；宽窄不一时是按排出来的那几格估的。
- 没有变化的事件。增删项、滚动之后重新读。

## 示例

```js
const strip = new RecyclerView();
strip.layoutManager = new LinearLayoutManager({ orientation: 'horizontal' });
strip.addEventListener('layoutchange', () => {
  console.log(strip.horizontalScrollRange, strip.verticalScrollRange);
});
```

**效果**：列表放进页面、排版之后，控制台输出一个大于 0 的数和 `0`。

## 对应的 Android API

`RecyclerView.computeHorizontalScrollRange()`。Java 返回像素，这里换成了 dp。

## 参见

- [`horizontalScrollOffset`](horizontalscrolloffset.md)、[`horizontalScrollExtent`](horizontalscrollextent.md)
