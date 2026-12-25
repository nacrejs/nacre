---
type: reference
native: "android.view.View#setHorizontalScrollbarTrackDrawable"
---

# `View`：`horizontalScrollbarTrackDrawable` 属性

**`horizontalScrollbarTrackDrawable`** 属性是横向滚动条的轨道，一个 [`Drawable`](../drawable.md)。

轨道是滑块底下、整条滚动条那么长的一条。`Drawable` 是一块能画出来的东西：一种颜色、一个渐变的圆角矩形、一张图片。

## 值

`Drawable`，或者 `null`（没有）。

- 可读：是。读回的是写进去的同一个对象。
- 可写：是。视图自由时也能写。
- 默认值：`null`。
- 是 `null` 时没有轨道，只画滑块。
- 要看得见，还要把 [`isHorizontalScrollBarEnabled`](ishorizontalscrollbarenabled.md) 设成 `true`。

### 写错时

不是 `Drawable` 也不是 `null`：抛 `TypeError`，比如 `horizontalScrollbarTrackDrawable: expected a Drawable, got Object`。抛了之后值不变。

## 示例

```js
const strip = new HorizontalScrollView();
strip.isHorizontalScrollBarEnabled = true;
strip.horizontalScrollbarThumbDrawable = new ColorDrawable('#cc3366');
strip.horizontalScrollbarTrackDrawable = new ColorDrawable('#00000010');
```

**效果**：`strip` 放进页面后，底边有一条很淡的灰色轨道，红色的滑块在上面移动。

## 对应的 Android API

`View.setHorizontalScrollbarTrackDrawable(Drawable)` 和 `getHorizontalScrollbarTrackDrawable()`。

## 参见

- [`horizontalScrollbarThumbDrawable`](horizontalscrollbarthumbdrawable.md)：滑块
- [`isHorizontalScrollBarEnabled`](ishorizontalscrollbarenabled.md)
- [`GradientDrawable`](../gradient-drawable.md)、[`ColorDrawable`](../color-drawable.md)
- [做一个能滚动的页面](../../guides/scrolling.md#显示滚动条)
