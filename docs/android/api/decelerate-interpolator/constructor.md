---
type: reference
native: "android.view.animation.DecelerateInterpolator#DecelerateInterpolator(float)"
---

# `DecelerateInterpolator()` 构造函数

**`DecelerateInterpolator()`** 构造函数创建一个 [`DecelerateInterpolator`](../decelerate-interpolator.md)。

## 语法

```
new DecelerateInterpolator()
new DecelerateInterpolator({ factor })
```

### 参数

**`options.factor`**

曲线有多陡：曲线是 1 − (1 − t)<sup>2 × factor</sup>，越大开始越快、结尾停得越缓。不写是 `1`。按 `Number()` 转换。

options 写 `null` 或不写，都当成空的。

### 返回值

一个新的 `DecelerateInterpolator`。

### 异常

**`TypeError`**

- 参数不是对象，比如照 Java 的写法直接传一个数 `new DecelerateInterpolator(2)`：`Failed to construct 'DecelerateInterpolator': parameter 1 is not of type 'object'.`
- `factor` 不是有限的数：`factor: expected a finite number, got "x"`。

## 示例

```js
const settle = new DecelerateInterpolator({ factor: 1.5 });
const enter = new ValueAnimator({ values: [80, 0], duration: 250, interpolator: settle });
console.log(enter.interpolator === settle);
```

**结果**：控制台输出 `true`。

## 对应的 Android API

`new DecelerateInterpolator(float factor)`。Java 按位置传 `factor`；JS 写在 options 里，按位置传会抛 `TypeError`。

## 参见

- [`DecelerateInterpolator`](../decelerate-interpolator.md)
- [`getInterpolation()`](../base-interpolator/getinterpolation.md)
