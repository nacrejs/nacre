---
type: reference
native: "android.view.View#setScrollbarFadingEnabled"
---

# `View`：`isScrollbarFadingEnabled` 属性

**`isScrollbarFadingEnabled`** 属性决定不滚动时滚动条会不会渐渐消失。

## 值

布尔值。

- 可读：是。
- 可写：是。视图自由时也能写。
- 默认值：`false`：滚动条一直显示。
- 写入时按 `Boolean()` 转换。
- 是 `true` 时，停止滚动 [`scrollBarDefaultDelayBeforeFade`](scrollbardefaultdelaybeforefade.md) 毫秒后滚动条开始变淡，用 [`scrollBarFadeDuration`](scrollbarfadeduration.md) 毫秒完全消失。

## 示例

```js
const scroller = new ScrollView();
scroller.isVerticalScrollBarEnabled = true;
scroller.verticalScrollbarThumbDrawable = new ColorDrawable('#888888');
scroller.isScrollbarFadingEnabled = true;
scroller.scrollBarDefaultDelayBeforeFade = 800;
scroller.scrollBarFadeDuration = 500;
```

**效果**：`scroller` 放进页面后，停止滚动 800 毫秒后滚动条开始变淡，再过 500 毫秒消失。

## 对应的 Android API

`View.setScrollbarFadingEnabled(boolean)` 和 `isScrollbarFadingEnabled()`。

## 参见

- [`scrollBarDefaultDelayBeforeFade`](scrollbardefaultdelaybeforefade.md)、[`scrollBarFadeDuration`](scrollbarfadeduration.md)
- [`isVerticalScrollBarEnabled`](isverticalscrollbarenabled.md)
