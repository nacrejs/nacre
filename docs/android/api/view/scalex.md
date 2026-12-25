---
type: reference
native: "android.view.View#setScaleX"
---

# `View`：`scaleX` 属性

**`scaleX`** 属性是视图在水平方向上的缩放倍数，以 [`pivot`](pivot.md) 为中心缩放。

## 值

数，倍数，可以是小数和负数。

- 可读：是。
- 可写：是。视图自由时也能写。
- 默认值：`1`，原大小。
- 大于 1 放大，0 到 1 之间缩小，0 时水平方向缩成没有，负数是翻转之后再缩放：`-1` 是水平方向镜像。
- 只改视图画出来的样子，不改排版：父视图和别的子视图的位置不受影响。
- 动画也会改它：[`animate()`](animate.md) 和 [`ObjectAnimator`](../object-animator.md)。视图在页面上时读到的是系统现在的值，动画跑到一半读到的是中间值；视图拿下来时，那一刻的值留在 JS 里。

### 写错时

不是有限的数（`'x'`、`NaN`、`undefined`）：抛 `TypeError`，比如 `scaleX: expected a finite number, got "x"`，值不变。字符串里的数照常转换。

## 示例

```js
const icon = new View();
icon.scaleX = 1.5;
console.log(icon.scaleX);
```

**结果**：控制台输出 `1.5`。放进页面后，`icon` 以中心为准横向拉宽到 1.5 倍。

```js
const button = new TextView();
button.text = '按我';
button.addEventListener('click', async () => {
  await button.animate({ scaleX: 0.95, scaleY: 0.95 }, { duration: 80 });
  await button.animate({ scaleX: 1, scaleY: 1 }, { duration: 80 });
});
```

**效果**：点一下 `button`，它先缩到 95%，再弹回原大小。

## 对应的 Android API

`View.setScaleX(float)` 和 `getScaleX()`。

## 参见

- [`scaleY`](scaley.md)：另一个方向的缩放
- [`pivot`](pivot.md)：缩放的中心
- [`animate()`](animate.md)：用动画改它
