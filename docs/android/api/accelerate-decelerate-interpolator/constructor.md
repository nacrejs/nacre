---
type: reference
native: "android.view.animation.AccelerateDecelerateInterpolator#AccelerateDecelerateInterpolator()"
---

# `AccelerateDecelerateInterpolator()` 构造函数

**`AccelerateDecelerateInterpolator()`** 构造函数创建一个 [`AccelerateDecelerateInterpolator`](../accelerate-decelerate-interpolator.md)。

## 语法

```
new AccelerateDecelerateInterpolator()
```

### 参数

无。

### 返回值

一个新的 `AccelerateDecelerateInterpolator`。

### 异常

无。

## 示例

```js
const fade = new ValueAnimator({ values: [0, 1], interpolator: new AccelerateDecelerateInterpolator() });
console.log(fade.interpolator !== null);
```

**结果**：控制台输出 `true`。效果和 `interpolator` 写 `null` 一样。

## 对应的 Android API

`new AccelerateDecelerateInterpolator()`。

## 参见

- [`AccelerateDecelerateInterpolator`](../accelerate-decelerate-interpolator.md)
- [`getInterpolation()`](../base-interpolator/getinterpolation.md)
