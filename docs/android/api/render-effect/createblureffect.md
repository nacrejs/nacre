---
type: reference
native: "android.graphics.RenderEffect#createBlurEffect"
---

# `RenderEffect.createBlurEffect()` 静态方法

**`RenderEffect.createBlurEffect()`** 静态方法创建一个高斯模糊的 [`RenderEffect`](../render-effect.md)。写进视图的 [`renderEffect`](../view/rendereffect.md)，整个视图就被模糊。

Android 12 起才有。Android 11 上全局没有 `RenderEffect`，先判断 `typeof RenderEffect !== 'undefined'`。

## 语法

```
RenderEffect.createBlurEffect({ radiusX, radiusY })
RenderEffect.createBlurEffect({ radiusX, radiusY, edgeTreatment })
```

### 参数

**`options.radiusX`**

水平方向的模糊半径，dp，0 或更大，可以是小数。必须给。越大越模糊。

**`options.radiusY`**

竖直方向的模糊半径，dp，0 或更大，可以是小数。必须给。两个方向一样时写同一个数。

**`options.edgeTreatment`**

可选。模糊到视图边缘时，边缘外面当成什么：

| 取值 | 边缘外面 |
| --- | --- |
| `'clamp'` | 重复边上那一排像素 |
| `'repeat'` | 把整个画面平铺过去 |
| `'mirror'` | 把整个画面镜像着平铺过去 |
| `'decal'` | 透明：边缘被模糊得渐渐变透明 |

不给时是 `'clamp'`。

### 返回值

一个新的 `RenderEffect`。它不能改，也没有能读的成员。半径是 dp，写进视图后按那个页面的密度换成像素。

### 异常

**`TypeError`**

- 一个参数都没传：`Failed to execute 'createBlurEffect' on 'RenderEffect': 1 argument required, but only 0 present.`
- 参数不是对象，比如照 Java 按位置传 `createBlurEffect(4, 4)`：`Failed to execute 'createBlurEffect' on 'RenderEffect': parameter 1 is not of type 'object'.`
- 少了半径：`Failed to execute 'createBlurEffect' on 'RenderEffect': required member radiusY is undefined.`
- 半径不是有限的数：`Failed to execute 'createBlurEffect' on 'RenderEffect': expected a finite number, got "x"`。
- `edgeTreatment` 不在上表里：`edgeTreatment has no value "blurry"; expected one of: clamp / repeat / mirror / decal`。

**`RangeError`**

半径是负数：`Failed to execute 'createBlurEffect' on 'RenderEffect': expected a number not less than 0, got -1`。

## 示例

```js
if (typeof RenderEffect !== 'undefined') {
  const frosted = RenderEffect.createBlurEffect({ radiusX: 8, radiusY: 8 });
  const soft = RenderEffect.createBlurEffect({ radiusX: 2, radiusY: 2, edgeTreatment: 'decal' });
  console.log(frosted instanceof RenderEffect, soft instanceof RenderEffect);
}
```

**结果**：Android 12 起控制台输出 `true true`。

```js
const header = new LinearLayout();
if (typeof RenderEffect !== 'undefined') {
  header.renderEffect = RenderEffect.createBlurEffect({ radiusX: 16, radiusY: 0 });
}
```

**效果**：放进页面后，`header` 只在水平方向被模糊，像横向拖出了残影。

## 对应的 Android API

`RenderEffect.createBlurEffect(float radiusX, float radiusY, Shader.TileMode edgeTreatment)` 和 `createBlurEffect(float, float)`。这里收一个 options 对象，半径是 dp；`Shader.TileMode.CLAMP` 写成 `'clamp'`，其余同理。

## 参见

- [`View`：`renderEffect`](../view/rendereffect.md)：把效果加到视图上
