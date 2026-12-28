---
type: reference
native: "android.view.animation.AccelerateInterpolator#AccelerateInterpolator(float)"
---

# `AccelerateInterpolator()` 构造函数

**`AccelerateInterpolator()`** 构造函数创建一个 [`AccelerateInterpolator`](../accelerate-interpolator.md)。

## 语法

```
new AccelerateInterpolator()
new AccelerateInterpolator({ factor })
```

### 参数

**`options.factor`**

曲线有多陡：曲线是 t<sup>2 × factor</sup>，越大开始越慢、结束越陡。不写是 `1`。按 `Number()` 转换。

options 写 `null` 或不写，都当成空的。

### 返回值

一个新的 `AccelerateInterpolator`。

### 异常

**`TypeError`**

- 参数不是对象，比如照 Java 的写法直接传一个数 `new AccelerateInterpolator(2)`：`Failed to construct 'AccelerateInterpolator': parameter 1 is not of type 'object'.`
- `factor` 不是有限的数：`factor: expected a finite number, got "x"`。

## 示例

```js
const steep = new AccelerateInterpolator({ factor: 2 });
console.log(steep.getInterpolation(0.5));
```

**结果**：控制台输出 `0.0625`。

## 对应的 Android API

`new AccelerateInterpolator(float factor)`。Java 按位置传 `factor`；JS 写在 options 里，按位置传会抛 `TypeError`。

## 参见

- [`AccelerateInterpolator`](../accelerate-interpolator.md)
- [`getInterpolation()`](../base-interpolator/getinterpolation.md)
