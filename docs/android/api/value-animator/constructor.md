---
type: reference
native: "android.animation.ValueAnimator#ValueAnimator()"
---

# `ValueAnimator()` 构造函数

**`ValueAnimator()`** 构造函数用一个 options 对象创建一个 [`ValueAnimator`](../value-animator.md)。

## 语法

```
new ValueAnimator({ values })
new ValueAnimator({ values, duration, startDelay, interpolator, repeatCount, repeatMode })
```

### 参数

options 的每个成员也是同名的属性，取值、默认值和效果见各自的属性页。值是 `undefined` 的成员当成没写。

**`options.values`**

必填。依次经过的值：至少一个，全部是数，或者全部是 CSS 颜色字符串。见 [`values`](values.md)。

**`options.duration`**

播一遍用多久，毫秒，不小于 0。不写是 `300`。见 [`duration`](duration.md)。

**`options.startDelay`**

开始之前等多久，毫秒，不小于 0。不写是 `0`。见 [`startDelay`](startdelay.md)。

**`options.interpolator`**

速度曲线，一个插值器或 `null`。不写是 `null`：先加速后减速。见 [`interpolator`](interpolator.md)。

**`options.repeatCount`**

播完第一遍之后再重复几遍，`Infinity` 是一直重复。不写是 `0`。见 [`repeatCount`](repeatcount.md)。

**`options.repeatMode`**

`'restart'` 或 `'reverse'`。不写是 `'restart'`。见 [`repeatMode`](repeatmode.md)。

### 返回值

一个新的 `ValueAnimator`，还没开始播放。

### 异常

全部成员先检查完再创建，有一个不对就抛，不会建出一个只设了一半的 animator。报错的开头都是 `Failed to construct 'ValueAnimator': `，下面只写后半句。

**`TypeError`**

- 不传参数：`1 argument required, but only 0 present.`
- 参数不是对象：`parameter 1 is not of type 'object'.`
- `values` 没传或不是数组：`values must be an array`。
- `values` 里数和字符串混着、或有不是有限数的数：`values[0] must be a finite number`（下标对应出错的元素）。
- `values` 里有写错的颜色：`values: invalid CSS color "nope"`。
- `duration`、`startDelay` 不是有限的数：比如 `duration: expected a finite number, got "long"`。
- `interpolator` 不是插值器：`interpolator: expected a BaseInterpolator or null, got Object`。
- `repeatCount` 是 `NaN` 或者转不成数：`repeatCount: expected a non-negative integer or Infinity`。
- `repeatMode` 写错：`repeatMode has no value "pingpong"; expected one of: restart / reverse`。

**`RangeError`**

- `values` 是空数组：`values must not be empty`。
- `duration`、`startDelay` 是负数：比如 `duration: expected a non-negative number, got -1`。
- `repeatCount` 是负数：`repeatCount: expected a non-negative integer or Infinity`。

## 示例

```js
const pulse = new ValueAnimator({
  values: [1, 1.2, 1],
  duration: 600,
  interpolator: new LinearInterpolator(),
  repeatCount: Infinity,
});
console.log(pulse.duration, pulse.repeatCount, pulse.isStarted);
```

**结果**：控制台输出 `600 Infinity false`。

```js
try {
  new ValueAnimator({ values: [] });
} catch (err) {
  console.log(String(err));
}
```

**结果**：控制台输出 `RangeError: Failed to construct 'ValueAnimator': values must not be empty`。

## 对应的 Android API

`ValueAnimator.ofFloat()`、`ofArgb()` 和一串 setter。JS 里一律用 `new` 加 options：数的动画和颜色的动画都是 `new ValueAnimator()`，由 `values` 里是数还是颜色决定。

## 参见

- [`ValueAnimator`](../value-animator.md)
- [`ObjectAnimator()`](../object-animator/constructor.md)：多三个成员：`target`、`propertyName`、`autoCancel`
