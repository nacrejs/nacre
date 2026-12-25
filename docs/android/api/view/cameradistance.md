---
type: reference
native: "android.view.View#setCameraDistance"
---

# `View`：`cameraDistance` 属性

**`cameraDistance`** 属性是绕水平轴、竖直轴旋转（[`rotationX`](rotationx.md)、[`rotationY`](rotationy.md)）时，观察点离视图的距离，单位是 [dp](../units.md)。距离越小透视越强，近的部分越大，远的部分越小。

## 值

数，dp，0 或更大，可以是小数。

- 可读：是。
- 可写：是。视图自由时也能写。
- 默认值：`1280`，新建的视图在系统里就是这个距离。
- 只影响 `rotationX` 和 `rotationY`，对 [`rotation`](rotation.md)、缩放、平移没有作用。
- 视图转到接近 90° 时，距离太小会让视图的近端放得很大。翻转动画里常把它调大，比如 `4000`。

### 写错时

- 不是有限的数：抛 `TypeError`，比如 `cameraDistance: expected a finite number, got "x"`。
- 负数：抛 `RangeError`，比如 `cameraDistance: expected a number not less than 0, got -1`。
- 抛了之后值不变。字符串里的数照常转换。

## 示例

```js
const card = new View();
card.cameraDistance = 4000;
card.rotationY = 60;
console.log(card.cameraDistance);
```

**结果**：控制台输出 `4000`。放进页面后，`card` 绕竖直轴转 60°，透视比默认的弱。

## 对应的 Android API

`View.setCameraDistance(float)` 和 `getCameraDistance()`。Java 收像素，这里是 dp。

## 参见

- [`rotationX`](rotationx.md)、[`rotationY`](rotationy.md)：受它影响的两种旋转
