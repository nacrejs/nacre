---
type: reference
native: "android.view.View#setVerticalScrollBarEnabled"
---

# `View`：`isVerticalScrollBarEnabled` 属性

**`isVerticalScrollBarEnabled`** 属性决定视图竖着滚动时画不画纵向滚动条。

滚动条是视图边上的一个细条，表示现在滚到了内容的哪一段。它由滑块（表示看得见的那一段）和轨道（滑块底下的那一条）组成。

## 值

布尔值。

- 可读：是。
- 可写：是。视图自由时也能写。
- 默认值：`false`，[`ScrollView`](../scroll-view.md) 也是。
- 写入时按 `Boolean()` 转换：`0` 得到 `false`。
- 只设成 `true` 看不见滚动条：视图默认没有滑块，还要给 [`verticalScrollbarThumbDrawable`](verticalscrollbarthumbdrawable.md) 一个 `Drawable`。

## 示例

```js
const scroller = new ScrollView();
scroller.isVerticalScrollBarEnabled = true;
const thumb = new GradientDrawable();
thumb.color = '#3366cc';
thumb.cornerRadius = 3;
scroller.verticalScrollbarThumbDrawable = thumb;
```

**效果**：`scroller` 放进页面后，滚动时右边出现一个蓝色的圆角滑块。

## 对应的 Android API

`View.setVerticalScrollBarEnabled(boolean)` 和 `isVerticalScrollBarEnabled()`。

## 参见

- [`isHorizontalScrollBarEnabled`](ishorizontalscrollbarenabled.md)
- [`verticalScrollbarThumbDrawable`](verticalscrollbarthumbdrawable.md)、[`verticalScrollbarTrackDrawable`](verticalscrollbartrackdrawable.md)
- [`scrollBarSize`](scrollbarsize.md)、[`scrollBarStyle`](scrollbarstyle.md)、[`verticalScrollbarPosition`](verticalscrollbarposition.md)
- [`isScrollbarFadingEnabled`](isscrollbarfadingenabled.md)
- [做一个能滚动的页面](../../guides/scrolling.md#显示滚动条)
