---
type: reference
native: "android.widget.ScrollView#setFillViewport"
---

# `ScrollView`：`isFillViewport` 属性

**`isFillViewport`** 属性决定内容比 `ScrollView` 矮时，要不要把内容拉到和 `ScrollView` 一样高。

## 值

布尔值。

- 可读：是。
- 可写：是。视图自由时也能写。
- 默认值：`false`：内容多高就多高，比 `ScrollView` 矮时下面空着。
- 写入时按 `Boolean()` 转换。
- 是 `true` 时，内容比 `ScrollView` 高的时候不受影响，照常滚动。

## 示例

```js
const scroller = new ScrollView();
const screen = new LinearLayout();
screen.orientation = 'vertical';
screen.background = new ColorDrawable('#f4f5fa');
scroller.contentView = screen;
scroller.isFillViewport = true;
```

**效果**：`scroller` 放进页面后，即使 `screen` 里只有几行字，它的背景色也铺到 `scroller` 的底边。

## 对应的 Android API

`ScrollView.setFillViewport(boolean)` 和 `isFillViewport()`。

## 参见

- [`contentView`](contentview.md)
- [做一个能滚动的页面](../../guides/scrolling.md#内容很短时铺满)
