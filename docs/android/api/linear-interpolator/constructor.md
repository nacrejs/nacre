---
type: reference
native: "android.view.animation.LinearInterpolator#LinearInterpolator()"
---

# `LinearInterpolator()` 构造函数

**`LinearInterpolator()`** 构造函数创建一个 [`LinearInterpolator`](../linear-interpolator.md)。

## 语法

```
new LinearInterpolator()
```

### 参数

无。

### 返回值

一个新的 `LinearInterpolator`。

### 异常

无。

## 示例

```js
const linear = new LinearInterpolator();
console.log(linear.getInterpolation(0.3));
```

**结果**：控制台输出 `0.3` 附近的数（按 32 位浮点数算）。

## 对应的 Android API

`new LinearInterpolator()`。

## 参见

- [`LinearInterpolator`](../linear-interpolator.md)
- [`getInterpolation()`](../base-interpolator/getinterpolation.md)
