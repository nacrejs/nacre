---
type: reference
native: "android.view.View#setHorizontalScrollbarThumbDrawable"
---

# `View`：`horizontalScrollbarThumbDrawable` 属性

**`horizontalScrollbarThumbDrawable`** 属性是横向滚动条的滑块，一个 [`Drawable`](../drawable.md)。

滑块是滚动条上表示看得见的那一段内容的部分，跟着滚动移动。`Drawable` 是一块能画出来的东西：一种颜色、一个渐变的圆角矩形、一张图片。

## 值

`Drawable`，或者 `null`（没有）。

- 可读：是。读回的是写进去的同一个对象。
- 可写：是。视图自由时也能写。
- 默认值：`null`。
- 视图默认没有滑块：打开滚动条之后，给它一个 `Drawable` 才看得见滚动条。
- 要看得见，还要把 [`isHorizontalScrollBarEnabled`](ishorizontalscrollbarenabled.md) 设成 `true`。

### 写错时

不是 `Drawable` 也不是 `null`：抛 `TypeError`，比如 `horizontalScrollbarThumbDrawable: expected a Drawable, got Object`。抛了之后值不变。

## 示例

```js
const strip = new HorizontalScrollView();
strip.isHorizontalScrollBarEnabled = true;
strip.horizontalScrollbarThumbDrawable = new ColorDrawable('#cc3366');
```

**效果**：`strip` 放进页面后，横着滚动时底边出现一个红色的滑块。

## 对应的 Android API

`View.setHorizontalScrollbarThumbDrawable(Drawable)` 和 `getHorizontalScrollbarThumbDrawable()`。

## 参见

- [`horizontalScrollbarTrackDrawable`](horizontalscrollbartrackdrawable.md)：滑块底下的轨道
- [`isHorizontalScrollBarEnabled`](ishorizontalscrollbarenabled.md)
- [`GradientDrawable`](../gradient-drawable.md)、[`ColorDrawable`](../color-drawable.md)
- [做一个能滚动的页面](../../guides/scrolling.md#显示滚动条)
