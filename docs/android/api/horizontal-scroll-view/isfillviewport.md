---
type: reference
native: "android.widget.HorizontalScrollView#setFillViewport"
---

# `HorizontalScrollView`：`isFillViewport` 属性

**`isFillViewport`** 属性决定内容比 `HorizontalScrollView` 窄时，要不要把内容拉到和 `HorizontalScrollView` 一样宽。

## 值

布尔值。

- 可读：是。
- 可写：是。视图自由时也能写。
- 默认值：`false`：内容多宽就多宽，比 `HorizontalScrollView` 窄时右边空着。
- 写入时按 `Boolean()` 转换。
- 是 `true` 时，内容比 `HorizontalScrollView` 宽的时候不受影响，照常滚动。

## 示例

```js
const strip = new HorizontalScrollView();
const row = new LinearLayout();
row.background = new ColorDrawable('#f4f5fa');
strip.contentView = row;
strip.isFillViewport = true;
```

**效果**：`strip` 放进页面后，即使 `row` 里只有两三个标签，它的背景色也铺到 `strip` 的右边。

## 对应的 Android API

`HorizontalScrollView.setFillViewport(boolean)` 和 `isFillViewport()`。

## 参见

- [`contentView`](contentview.md)
- [`ScrollView.isFillViewport`](../scroll-view/isfillviewport.md)
