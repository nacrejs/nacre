---
type: reference
native: "android.view.View#setOnScrollChangeListener"
---

# `View`：`scroll` 事件

**`scroll`** 事件在视图的滚动位置变了时派发。新的位置读 [`scrollX`](scrollx.md)、[`scrollY`](scrolly.md)。

## 语法

```
view.addEventListener('scroll', (event) => { })
```

## 事件对象

[`Event`](../event.md)。`target` 是滚动的视图，不能取消，不带别的数据。

列表 [`RecyclerView`](../recycler-view.md) 的 `scroll` 用的是另一个事件对象，带这次滚了多远，见 [`RecyclerViewScrollEvent`](../recycler-view-scroll-event.md)。

## 什么时候派发

- 滚动位置变了，不管是谁改的：用户的手指、代码写 `scrollX` / `scrollY`、[`smoothScrollTo()`](../scroll-view/smoothscrollto.md)、[`fling()`](../scroll-view/fling.md)。
- 带动画的滚动（`smoothScrollTo()`、`fling()`、手指甩出去之后）一路上派发很多次。
- 写成和现在一样的位置，不派发。
- 在滚动位置改变的当场同步派发（比如写 `scrollY` 时立即触发）。监听器里读到的是变了之后的位置。
- 视图自由时就能加监听器，放进页面后开始收到。

## 示例

```js
application.addEventListener('activitycreate', (e) => {
  const scroller = new ScrollView();
  const column = new LinearLayout();
  column.orientation = 'vertical';
  for (let i = 1; i <= 80; i++) {
    const row = new TextView();
    row.text = '第 ' + i + ' 行';
    row.textSize = 20;
    column.addView(row);
  }
  scroller.contentView = column;
  e.activity.contentView = scroller;

  scroller.addEventListener('scroll', () => {
    console.log('滚到了', scroller.scrollY);
  });
});
```

**效果**：用户上下滑动时，控制台不停输出当前的滚动位置（dp）。

## 对应的 Android API

`View.setOnScrollChangeListener()`。Java 的回调带新旧两个位置，JS 的事件不带：新的位置读 `scrollX`、`scrollY`，要旧的位置，自己在上一次事件里记下。

## 参见

- [`scrollY`](scrolly.md)、[`scrollX`](scrollx.md)
- [`canScroll()`](canscroll.md)：知道到没到头
- [做一个能滚动的页面](../../guides/scrolling.md#知道现在滚到了哪里)
