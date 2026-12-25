---
type: reference
native: "android.view.View#setScrollX"
---

# `View`：`scrollX` 属性

**`scrollX`** 属性是视图的横向滚动位置，单位是 dp：视图的内容向左移出了多少。

## 值

数，可以是小数和负数。

- 可读：是。
- 可写：是。视图自由时也能写。
- 默认值：`0`。
- 是 0 时内容在最左边。值越大，内容向左移得越多，右边的内容露出来。
- [`HorizontalScrollView`](../horizontal-scroll-view.md) 把它限制在内容的范围里：写负数得到 0，写超过右端的数得到能滚到的最大值。别的视图不限制范围，可以是负数。
- [`ScrollView`](../scroll-view.md) 只能竖着滚，它的 `scrollX` 写什么都是 0。
- 用户的手指、[`fling()`](../horizontal-scroll-view/fling.md)、[`smoothScrollTo()`](../horizontal-scroll-view/smoothscrollto.md)、[`fullScroll()`](../horizontal-scroll-view/fullscroll.md) 这些也会改它。视图在页面上时，读到的是此刻的位置；从页面上拿下来时，那一刻的位置留在 JS 里。
- 写进去的值要等视图排完版才生效：视图自由时写的、刚放进页面时写的、刚换了内容时写的，都在排完版之后滚过去。生效之前读到的是写进去的值。
- 交给系统时换成整像素，读回的还是写进去的数。
- 用户在系统设置里改了显示大小时，滚动位置按 dp 保留。
- 变了时派发 [`scroll`](scroll-event.md) 事件。写成和现在一样的值不派发。

### 写错时

不是有限的数（`'abc'`、`NaN`）：抛 `TypeError`，比如 `scrollX: expected a finite number, got "abc"`。抛了之后值不变。字符串里的数照常转换：`'7.5'` 得到 7.5。

## 示例

```js
application.addEventListener('activitycreate', (e) => {
  const strip = new HorizontalScrollView();
  const row = new LinearLayout();
  for (let i = 1; i <= 30; i++) {
    const tag = new TextView();
    tag.text = '标签 ' + i;
    tag.paddingStart = 12;
    tag.paddingEnd = 12;
    row.addView(tag);
  }
  strip.contentView = row;
  strip.scrollX = 300;
  e.activity.contentView = strip;
});
```

**效果**：页面出现时，这一排标签已经向左滚了 300 dp。

## 对应的 Android API

`View.setScrollX(int)`、`getScrollX()` 和 `scrollTo(x, y)`。Java 的 `scrollBy(dx, 0)` 写成 `view.scrollX += dx`。Java 是整像素，JS 是 dp。

## 参见

- [`scrollY`](scrolly.md)：纵向滚动位置
- [`HorizontalScrollView`](../horizontal-scroll-view.md)
