---
type: reference
native: "android.view.View#setScaleY"
---

# `View`：`scaleY` 属性

**`scaleY`** 属性是视图在竖直方向上的缩放倍数，以 [`pivot`](pivot.md) 为中心缩放。

## 值

数，倍数，可以是小数和负数。

- 可读：是。
- 可写：是。视图自由时也能写。
- 默认值：`1`，原大小。
- 大于 1 放大，0 到 1 之间缩小，0 时竖直方向缩成没有，负数是翻转之后再缩放：`-1` 是竖直方向镜像。
- 只改视图画出来的样子，不改排版：父视图和别的子视图的位置不受影响。
- 动画也会改它：[`animate()`](animate.md) 和 [`ObjectAnimator`](../object-animator.md)。视图在页面上时读到的是系统现在的值，动画跑到一半读到的是中间值；视图拿下来时，那一刻的值留在 JS 里。

### 写错时

不是有限的数（`'x'`、`NaN`、`undefined`）：抛 `TypeError`，比如 `scaleY: expected a finite number, got "x"`，值不变。字符串里的数照常转换。

## 示例

```js
const icon = new View();
icon.scaleY = -1;
console.log(icon.scaleY);
```

**结果**：控制台输出 `-1`。放进页面后，`icon` 上下翻转。

## 对应的 Android API

`View.setScaleY(float)` 和 `getScaleY()`。

## 参见

- [`scaleX`](scalex.md)：另一个方向的缩放
- [`pivot`](pivot.md)：缩放的中心
- [`animate()`](animate.md)：用动画改它
