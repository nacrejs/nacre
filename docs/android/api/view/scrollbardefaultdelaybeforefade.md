---
type: reference
native: "android.view.View#setScrollBarDefaultDelayBeforeFade"
---

# `View`：`scrollBarDefaultDelayBeforeFade` 属性

**`scrollBarDefaultDelayBeforeFade`** 属性是停止滚动之后，过多久滚动条开始变淡，单位是[毫秒](../units.md)。

## 值

不小于 0 的数。

- 可读：是。
- 可写：是。视图自由时也能写。
- 默认值：`300`。
- 交给系统时四舍五入成整毫秒。
- 只在 [`isScrollbarFadingEnabled`](isscrollbarfadingenabled.md) 是 `true` 时起作用。

### 写错时

- 负数：抛 `RangeError`，比如 `scrollBarDefaultDelayBeforeFade: expected a number not less than 0, got -1`。
- 不是有限的数：抛 `TypeError`，比如 `scrollBarDefaultDelayBeforeFade: expected a finite number, got "slow"`。

抛了之后值不变。

## 示例

```js
const scroller = new ScrollView();
scroller.isScrollbarFadingEnabled = true;
scroller.scrollBarDefaultDelayBeforeFade = 1500;
```

**效果**：`scroller` 放进页面后，停止滚动 1.5 秒后滚动条才开始变淡。

## 对应的 Android API

`View.setScrollBarDefaultDelayBeforeFade(int)` 和 `getScrollBarDefaultDelayBeforeFade()`。

## 参见

- [`isScrollbarFadingEnabled`](isscrollbarfadingenabled.md)
- [`scrollBarFadeDuration`](scrollbarfadeduration.md)
