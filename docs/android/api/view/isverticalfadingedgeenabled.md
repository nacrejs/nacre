---
type: reference
native: "android.view.View#setVerticalFadingEdgeEnabled"
---

# `View`：`isVerticalFadingEdgeEnabled` 属性

**`isVerticalFadingEdgeEnabled`** 属性决定视图的上下两边有没有渐隐：内容滚到上边、下边时渐渐变淡，提示那边还有内容。

## 值

布尔值。

- 可读：是。
- 可写：是。视图自由时也能写。
- 默认值：`false`。
- 写入时按 `Boolean()` 转换。
- 渐隐的长度是 [`fadingEdgeLength`](fadingedgelength.md)。

## 示例

```js
const scroller = new ScrollView();
scroller.isVerticalFadingEdgeEnabled = true;
scroller.fadingEdgeLength = 32;
```

**效果**：`scroller` 放进页面后，还能往下滚时，内容在底边的 32 dp 里渐渐变淡；滚过顶部之后上边也一样。

## 对应的 Android API

`View.setVerticalFadingEdgeEnabled(boolean)` 和 `isVerticalFadingEdgeEnabled()`。

## 参见

- [`isHorizontalFadingEdgeEnabled`](ishorizontalfadingedgeenabled.md)
- [`fadingEdgeLength`](fadingedgelength.md)
- [做一个能滚动的页面](../../guides/scrolling.md#让边上的内容渐渐变淡)
