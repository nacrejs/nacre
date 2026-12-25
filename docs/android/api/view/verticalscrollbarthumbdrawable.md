---
type: reference
native: "android.view.View#setVerticalScrollbarThumbDrawable"
---

# `View`：`verticalScrollbarThumbDrawable` 属性

**`verticalScrollbarThumbDrawable`** 属性是纵向滚动条的滑块，一个 [`Drawable`](../drawable.md)。

滑块是滚动条上表示看得见的那一段内容的部分，跟着滚动移动。`Drawable` 是一块能画出来的东西：一种颜色、一个渐变的圆角矩形、一张图片。

## 值

`Drawable`，或者 `null`（没有）。

- 可读：是。读回的是写进去的同一个对象。
- 可写：是。视图自由时也能写。
- 默认值：`null`。
- 视图默认没有滑块：打开滚动条之后，给它一个 `Drawable` 才看得见滚动条。
- 要看得见，还要把 [`isVerticalScrollBarEnabled`](isverticalscrollbarenabled.md) 设成 `true`。

### 写错时

不是 `Drawable` 也不是 `null`：抛 `TypeError`，比如 `verticalScrollbarThumbDrawable: expected a Drawable, got Object`。抛了之后值不变。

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

`View.setVerticalScrollbarThumbDrawable(Drawable)` 和 `getVerticalScrollbarThumbDrawable()`。

## 参见

- [`verticalScrollbarTrackDrawable`](verticalscrollbartrackdrawable.md)：滑块底下的轨道
- [`isVerticalScrollBarEnabled`](isverticalscrollbarenabled.md)
- [`GradientDrawable`](../gradient-drawable.md)、[`ColorDrawable`](../color-drawable.md)
- [做一个能滚动的页面](../../guides/scrolling.md#显示滚动条)
