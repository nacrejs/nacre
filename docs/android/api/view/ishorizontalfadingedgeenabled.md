---
type: reference
native: "android.view.View#setHorizontalFadingEdgeEnabled"
---

# `View`：`isHorizontalFadingEdgeEnabled` 属性

**`isHorizontalFadingEdgeEnabled`** 属性决定视图的左右两边有没有渐隐：内容滚到左边、右边时渐渐变淡，提示那边还有内容。

## 值

布尔值。

- 可读：是。
- 可写：是。视图自由时也能写。
- 默认值：`false`。
- 写入时按 `Boolean()` 转换。
- 渐隐的长度是 [`fadingEdgeLength`](fadingedgelength.md)。

## 示例

```js
const strip = new HorizontalScrollView();
strip.isHorizontalFadingEdgeEnabled = true;
```

**效果**：`strip` 放进页面后，还能往右滚时，内容在右边的 12 dp 里渐渐变淡。

## 对应的 Android API

`View.setHorizontalFadingEdgeEnabled(boolean)` 和 `isHorizontalFadingEdgeEnabled()`。

## 参见

- [`isVerticalFadingEdgeEnabled`](isverticalfadingedgeenabled.md)
- [`fadingEdgeLength`](fadingedgelength.md)
