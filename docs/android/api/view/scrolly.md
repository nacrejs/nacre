---
type: reference
native: "android.view.View#setScrollY"
---

# `View`：`scrollY` 属性

**`scrollY`** 属性是视图的纵向滚动位置，单位是 dp：视图的内容向上移出了多少。

## 值

数，可以是小数和负数。

- 可读：是。
- 可写：是。视图自由时也能写。
- 默认值：`0`。
- 是 0 时内容在最上面。值越大，内容向上移得越多，下面的内容露出来。
- [`ScrollView`](../scroll-view.md) 把它限制在内容的范围里：写负数得到 0，写超过底部的数得到能滚到的最大值。别的视图不限制范围，可以是负数。
- [`HorizontalScrollView`](../horizontal-scroll-view.md) 只能横着滚，它的 `scrollY` 写什么都是 0。
- 用户的手指、[`fling()`](../scroll-view/fling.md)、[`smoothScrollTo()`](../scroll-view/smoothscrollto.md)、[`fullScroll()`](../scroll-view/fullscroll.md) 这些也会改它。视图在页面上时，读到的是此刻的位置；从页面上拿下来时，那一刻的位置留在 JS 里。
- 写进去的值要等视图排完版才生效：视图自由时写的、刚放进页面时写的、`ScrollView` 刚换了内容时写的，都在排完版之后滚过去。生效之前读到的是写进去的值。
- 交给系统时换成整像素，读回的还是写进去的数。
- 用户在系统设置里改了显示大小时，滚动位置按 dp 保留，前后差不到 1 dp。
- 变了时派发 [`scroll`](scroll-event.md) 事件。写成和现在一样的值不派发。
- 在 `ScrollView` 上写它，会取消自由时用 [`scrollToDescendant()`](../scroll-view/scrolltodescendant.md) 记下、还没执行的滚动。

### 写错时

不是有限的数（`'abc'`、`NaN`）：抛 `TypeError`，比如 `scrollY: expected a finite number, got "abc"`。抛了之后值不变。字符串里的数照常转换：`'7.5'` 得到 7.5。

## 示例

```js
application.addEventListener('activitycreate', (e) => {
  const scroller = new ScrollView();
  const column = new LinearLayout();
  column.orientation = 'vertical';
  for (let i = 1; i <= 60; i++) {
    const row = new TextView();
    row.text = '第 ' + i + ' 行';
    row.textSize = 20;
    column.addView(row);
  }
  scroller.contentView = column;
  scroller.scrollY = 500;
  e.activity.contentView = scroller;
});
```

**效果**：页面出现时，列表已经向下滚了 500 dp，最上面的几行看不见。

```js
const scroller = new ScrollView();
scroller.scrollY = -100;
console.log(scroller.scrollY);
```

**结果**：控制台输出 `-100`。自由的 `ScrollView` 还没有内容的范围，读回写进去的值；放进页面、排完版后，它被限制成 0。

## 对应的 Android API

`View.setScrollY(int)`、`getScrollY()` 和 `scrollTo(x, y)`。Java 的 `scrollBy(0, dy)` 写成 `view.scrollY += dy`。Java 是整像素，JS 是 dp。

## 参见

- [`scrollX`](scrollx.md)：横向滚动位置
- [`scroll`](scroll-event.md) 事件
- [`smoothScrollTo()`](../scroll-view/smoothscrollto.md)：带动画地滚过去
- [做一个能滚动的页面](../../guides/scrolling.md)
