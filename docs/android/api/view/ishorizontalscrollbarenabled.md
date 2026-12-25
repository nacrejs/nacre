---
type: reference
native: "android.view.View#setHorizontalScrollBarEnabled"
---

# `View`：`isHorizontalScrollBarEnabled` 属性

**`isHorizontalScrollBarEnabled`** 属性决定视图横着滚动时画不画横向滚动条。

## 值

布尔值。

- 可读：是。
- 可写：是。视图自由时也能写。
- 默认值：`false`，[`HorizontalScrollView`](../horizontal-scroll-view.md) 也是。
- 写入时按 `Boolean()` 转换：`0` 得到 `false`。
- 只设成 `true` 看不见滚动条：视图默认没有滑块，还要给 [`horizontalScrollbarThumbDrawable`](horizontalscrollbarthumbdrawable.md) 一个 `Drawable`。

## 示例

```js
const strip = new HorizontalScrollView();
strip.isHorizontalScrollBarEnabled = true;
strip.horizontalScrollbarThumbDrawable = new ColorDrawable('#cc3366');
```

**效果**：`strip` 放进页面后，横着滚动时底边出现一个红色的滑块。

## 对应的 Android API

`View.setHorizontalScrollBarEnabled(boolean)` 和 `isHorizontalScrollBarEnabled()`。

## 参见

- [`isVerticalScrollBarEnabled`](isverticalscrollbarenabled.md)：什么是滚动条
- [`horizontalScrollbarThumbDrawable`](horizontalscrollbarthumbdrawable.md)、[`horizontalScrollbarTrackDrawable`](horizontalscrollbartrackdrawable.md)
