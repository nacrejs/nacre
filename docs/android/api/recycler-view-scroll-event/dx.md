---
type: reference
native: "androidx.recyclerview.widget.RecyclerView.OnScrollListener#onScrolled"
---

# `RecyclerViewScrollEvent`：`dx` 属性

**`dx`** 只读属性是列表这一次横着滚了多远，单位是 [dp](../units.md)。

## 值

数，可以是小数和负数。

- 只读。给它赋值抛 `TypeError`。
- 是这一次的距离，不是滚到了哪里。要知道一共滚了多远，读列表的 [`horizontalScrollOffset`](../recycler-view/horizontalscrolloffset.md)，或者自己把每一次的 `dx` 加起来。
- 正负和 [`scrollBy()`](../recycler-view/scrollby.md) 的 `dx` 是同一个方向。
- 竖着排的列表上是 0：在 Pixel 6（Android 17）上，竖着的列表 `scrollBy(0, 320)` 之后收到的 `dx` 是 `0`。
- 系统排完版、看得见的范围变了时，列表也派发一次 `scroll`，这时 `dx` 和 `dy` 都是 0。
- 用 [`new`](constructor.md) 创建时没给，是 `0`。

## 示例

```js
const strip = new RecyclerView();
strip.layoutManager = new LinearLayoutManager({ orientation: 'horizontal' });
strip.items = Array.from({ length: 20 }, (_, i) => 'c' + i);
let moved = 0;
strip.addEventListener('scroll', (e) => {
  moved += e.dx;
  console.log('横着一共滚了', moved, 'dp');
});
```

**效果**：格子在 `createview` 里建好、横着的列表放进页面后，用户左右划时，控制台输出累计横着滚过的 dp 数。

## 对应的 Android API

`RecyclerView.OnScrollListener.onScrolled(RecyclerView recyclerView, int dx, int dy)` 的参数 `dx`。Java 是像素，这里换成了 dp。

## 参见

- [`dy`](dy.md)：竖着滚了多远
- [`scroll`](../recycler-view/scroll-event.md)
- [`RecyclerViewScrollEvent`](../recycler-view-scroll-event.md)
