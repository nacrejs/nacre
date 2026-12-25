---
type: reference
native: "android.view.View#setScrollBarFadeDuration"
---

# `View`：`scrollBarFadeDuration` 属性

**`scrollBarFadeDuration`** 属性是滚动条从开始变淡到完全消失用多久，单位是[毫秒](../units.md)。

## 值

不小于 0 的数。

- 可读：是。
- 可写：是。视图自由时也能写。
- 默认值：`250`。
- 交给系统时四舍五入成整毫秒。
- 只在 [`isScrollbarFadingEnabled`](isscrollbarfadingenabled.md) 是 `true` 时起作用。

### 写错时

- 负数：抛 `RangeError`，比如 `scrollBarFadeDuration: expected a number not less than 0, got -1`。
- 不是有限的数：抛 `TypeError`，比如 `scrollBarFadeDuration: expected a finite number, got "slow"`。

抛了之后值不变。

## 示例

```js
const scroller = new ScrollView();
scroller.isScrollbarFadingEnabled = true;
scroller.scrollBarFadeDuration = 500;
```

**效果**：`scroller` 放进页面后，滚动条用 500 毫秒淡出。

## 对应的 Android API

`View.setScrollBarFadeDuration(int)` 和 `getScrollBarFadeDuration()`。

## 参见

- [`isScrollbarFadingEnabled`](isscrollbarfadingenabled.md)
- [`scrollBarDefaultDelayBeforeFade`](scrollbardefaultdelaybeforefade.md)
