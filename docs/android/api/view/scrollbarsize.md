---
type: reference
native: "android.view.View#setScrollBarSize"
---

# `View`：`scrollBarSize` 属性

**`scrollBarSize`** 属性是滚动条的粗细，单位是 [dp](../units.md)：纵向滚动条的宽度，横向滚动条的高度。

## 值

不小于 0 的数。

- 可读：是。
- 可写：是。视图自由时也能写。
- 默认值：`4`。
- 交给系统时换成整像素：四舍五入，不是 0 的至少 1 像素。读回的还是写进去的数。

### 写错时

- 负数：抛 `RangeError`，比如 `scrollBarSize: expected a number not less than 0, got -2`。
- 不是有限的数：抛 `TypeError`，比如 `scrollBarSize: expected a finite number, got "abc"`。

抛了之后值不变。

## 示例

```js
const scroller = new ScrollView();
scroller.isVerticalScrollBarEnabled = true;
scroller.verticalScrollbarThumbDrawable = new ColorDrawable('#888888');
scroller.scrollBarSize = 6;
```

**效果**：`scroller` 放进页面后，纵向滚动条宽 6 dp。

## 对应的 Android API

`View.setScrollBarSize(int)` 和 `getScrollBarSize()`。Java 是整像素，JS 是 dp。

## 参见

- [`isVerticalScrollBarEnabled`](isverticalscrollbarenabled.md)
- [`scrollBarStyle`](scrollbarstyle.md)
