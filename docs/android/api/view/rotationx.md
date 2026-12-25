---
type: reference
native: "android.view.View#setRotationX"
---

# `View`：`rotationX` 属性

**`rotationX`** 属性是视图绕水平轴转过的角度，单位是度。轴穿过 [`pivot`](pivot.md)，视图像翻日历一样上下翻转，带透视。

## 值

数，度，可以是小数和负数。

- 可读：是。
- 可写：是。视图自由时也能写。
- 默认值：`0`。
- 透视的强弱由 [`cameraDistance`](cameradistance.md) 决定：距离越小，近大远小越明显。
- 只改视图画出来的样子，不改排版。
- 动画也会改它：[`animate()`](animate.md) 和 [`ObjectAnimator`](../object-animator.md)。视图在页面上时读到的是系统现在的值，动画跑到一半读到的是中间值；视图拿下来时，那一刻的值留在 JS 里。

### 写错时

不是有限的数（`'x'`、`NaN`、`undefined`）：抛 `TypeError`，比如 `rotationX: expected a finite number, got "x"`，值不变。字符串里的数照常转换。

## 示例

```js
const card = new View();
card.rotationX = 30;
console.log(card.rotationX);
```

**结果**：控制台输出 `30`。放进页面后，`card` 绕穿过中心的水平轴倾斜 30°，上下边一边近一边远。

## 对应的 Android API

`View.setRotationX(float)` 和 `getRotationX()`。

## 参见

- [`rotationY`](rotationy.md)：绕竖直轴转
- [`rotation`](rotation.md)：在屏幕平面里转
- [`cameraDistance`](cameradistance.md)：透视的强弱
