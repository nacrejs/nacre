---
type: reference
native: "android.view.View#setRotationY"
---

# `View`：`rotationY` 属性

**`rotationY`** 属性是视图绕竖直轴转过的角度，单位是度。轴穿过 [`pivot`](pivot.md)，视图像翻书页一样左右翻转，带透视。

## 值

数，度，可以是小数和负数。

- 可读：是。
- 可写：是。视图自由时也能写。
- 默认值：`0`。
- 透视的强弱由 [`cameraDistance`](cameradistance.md) 决定：距离越小，近大远小越明显。
- 只改视图画出来的样子，不改排版。
- 动画也会改它：[`animate()`](animate.md) 和 [`ObjectAnimator`](../object-animator.md)。视图在页面上时读到的是系统现在的值，动画跑到一半读到的是中间值；视图拿下来时，那一刻的值留在 JS 里。

### 写错时

不是有限的数（`'x'`、`NaN`、`undefined`）：抛 `TypeError`，比如 `rotationY: expected a finite number, got "x"`，值不变。字符串里的数照常转换。

## 示例

```js
const card = new TextView();
card.text = '正面';
card.cameraDistance = 4000;
card.addEventListener('click', async () => {
  await card.animate({ rotationY: 90 }, { duration: 150 });
  card.text = card.text === '正面' ? '背面' : '正面';
  card.rotationY = -90;
  await card.animate({ rotationY: 0 }, { duration: 150 });
});
```

**效果**：点一下 `card`，它左右翻过去，翻到侧面时换成另一面的文字，再翻回正对屏幕。

## 对应的 Android API

`View.setRotationY(float)` 和 `getRotationY()`。

## 参见

- [`rotationX`](rotationx.md)：绕水平轴转
- [`cameraDistance`](cameradistance.md)：透视的强弱
- [`animate()`](animate.md)：用动画改它
