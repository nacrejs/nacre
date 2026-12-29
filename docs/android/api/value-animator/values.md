---
type: reference
native: "android.animation.ValueAnimator#setValues"
---

# `ValueAnimator`：`values` 属性

**`values`** 属性是动画依次经过的值：从第一个值开始，按顺序经过中间的值，停在最后一个值。

## 值

数的数组，或者 CSS 颜色字符串的数组，至少有一个元素。支持 `#rgb`、`#rrggbb`、`#rrggbbaa`、`rgb(...)`、`rgba(...)` 以及 `'transparent'`、`'black'`、`'white'`、`'red'`、`'green'`、`'blue'`。

- 可读：是。读回的是写进去的数组的冻结副本，元素和顺序都不变；没再写过时，每次读到的是同一个数组。
- 可写：是。随时能写，animator 不需要放进页面。写进去之后再改原来的数组，属性不变。
- 默认值：没有，构造时必须给。
- 全部是数：数的动画，[`animatedValue`](animatedvalue.md) 读出数。
- 全部是颜色字符串：颜色的动画，按颜色的各个分量渐变，`animatedValue` 在完全不透明时读出 `'#rrggbb'`，半透明时读出 `'rgba(r, g, b, alpha)'`。
- 两个以上的值时，一遍的时长平均分给相邻两个值之间的每一段。
- [`ObjectAnimator`](../object-animator/values.md) 只有一个值时从属性现在的值开始。
- 播放中写的新值在下一次播放时生效。

### 写错时

- 是空数组：抛 `RangeError`：`values: values must not be empty`。
- 不是数组：抛 `TypeError`：`values: values must be an array`。
- 数和字符串混着，或数里有 `NaN`、`Infinity`：抛 `TypeError`，比如 `values: values[0] must be a finite number`。
- 颜色写错：不抛异常，控制台输出一条警告，比如 `[Nacre] values: invalid CSS color "nope"`。
- 以上几种都保持原来的值。

## 示例

```js
const steps = new ValueAnimator({ values: [0, 100] });
steps.values = [0, 30, 100];
console.log(steps.values.join(', '), Object.isFrozen(steps.values));
```

**结果**：控制台输出 `0, 30, 100 true`。

```js
const fade = new ValueAnimator({ values: ['#000000', 'rgb(255, 255, 255)'], interpolator: new LinearInterpolator() });
fade.currentPlayTime = 300;
console.log(fade.values[1], fade.animatedValue);
```

**结果**：控制台输出 `rgb(255, 255, 255) #ffffff`。颜色原样读回，`animatedValue` 是规范化之后的写法。

## 对应的 Android API

`ValueAnimator.setFloatValues()`、`setIntValues()`、`setObjectValues()` 和 `setEvaluator(new ArgbEvaluator())`。JS 里只有这一个属性：数的数组是数的动画，颜色字符串的数组是颜色的动画。整数的动画就是数的动画，要整数自己用 `Math.round()` 取。

## 参见

- [`animatedValue`](animatedvalue.md)：当前的值
- [颜色](../colors.md)：颜色的写法
