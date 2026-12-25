---
type: reference
native: "android.view.View#setFadingEdgeLength"
---

# `View`：`fadingEdgeLength` 属性

**`fadingEdgeLength`** 属性是渐隐的长度，单位是 [dp](../units.md)：内容从边上往里多远开始变淡。上下、左右用同一个长度。

## 值

不小于 0 的数。

- 可读：是。
- 可写：是。视图自由时也能写。
- 默认值：`12`。
- 交给系统时换成整像素：四舍五入，不是 0 的至少 1 像素。读回的还是写进去的数。
- 只在 [`isVerticalFadingEdgeEnabled`](isverticalfadingedgeenabled.md) 或 [`isHorizontalFadingEdgeEnabled`](ishorizontalfadingedgeenabled.md) 是 `true` 时起作用。

### 写错时

- 负数：抛 `RangeError`，比如 `fadingEdgeLength: expected a number not less than 0, got -1`。
- 不是有限的数：抛 `TypeError`，比如 `fadingEdgeLength: expected a finite number, got "abc"`。

抛了之后值不变。

## 示例

```js
const scroller = new ScrollView();
scroller.isVerticalFadingEdgeEnabled = true;
scroller.fadingEdgeLength = 32;
```

**效果**：`scroller` 放进页面后，渐隐从上下两边往里 32 dp。

## 对应的 Android API

`View.setFadingEdgeLength(int)`。JS 是一个可读写的属性，读回写进去的值。Java 是整像素，JS 是 dp。

## 参见

- [`isVerticalFadingEdgeEnabled`](isverticalfadingedgeenabled.md)
- [`isHorizontalFadingEdgeEnabled`](ishorizontalfadingedgeenabled.md)
