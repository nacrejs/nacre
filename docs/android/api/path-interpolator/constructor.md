---
type: reference
native: "android.view.animation.PathInterpolator#PathInterpolator(float, float, float, float)"
---

# `PathInterpolator()` 构造函数

**`PathInterpolator()`** 构造函数创建一个 [`PathInterpolator`](../path-interpolator.md)。

## 语法

```
new PathInterpolator({ x1, y1, x2, y2 })
```

### 参数

**`options.x1`**、**`options.y1`**

必填。第一个控制点。`x1` 在 0 到 1 之间。

**`options.x2`**、**`options.y2`**

必填。第二个控制点。`x2` 在 0 到 1 之间。

四个成员都按 `Number()` 转换。

### 返回值

一个新的 `PathInterpolator`。

### 异常

**`TypeError`**

- 不传参数：`Failed to construct 'PathInterpolator': 1 argument required, but only 0 present.`
- 参数不是对象，比如照 Java 的写法传四个数：`Failed to construct 'PathInterpolator': parameter 1 is not of type 'object'.`
- 少一个成员或成员不是有限的数：比如 `x1: expected a finite number, got "x"`。

**`RangeError`**

- `x1` 或 `x2` 不在 0 到 1 之间：`PathInterpolator: x1 and x2 must be between 0 and 1`。

## 示例

```js
const springy = new PathInterpolator({ x1: 0.3, y1: 1.6, x2: 0.6, y2: 1.2 });
console.log(springy.getInterpolation(0.5) > 1);
```

**结果**：控制台输出 `true`：`y1`、`y2` 大于 1，曲线在中途冲过了终点。

## 对应的 Android API

`new PathInterpolator(float controlX1, float controlY1, float controlX2, float controlY2)`。Java 按位置传四个数；JS 写在 options 里，按位置传会抛 `TypeError`。

## 参见

- [`PathInterpolator`](../path-interpolator.md)
- [`getInterpolation()`](../base-interpolator/getinterpolation.md)
