---
type: reference
native: "android.animation.ValueAnimator#setDuration"
---

# `ValueAnimator`：`duration` 属性

**`duration`** 属性是动画播一遍用多久，单位是毫秒。

## 值

数，0 或更大。

- 可读：是。读回的是写进去的数。
- 可写：是。随时能写，animator 不需要放进页面。
- 默认值：`300`。
- 有重复时，每一遍都用这么久。不包括 [`startDelay`](startdelay.md)。
- 实际的时长还要乘以系统的动画时长缩放 [`application.animatorDurationScale`](../application/animatordurationscale.md)。缩放是 0 时动画一开始就结束。
- 交给系统时四舍五入到整毫秒，读回的还是写进去的数。
- 播放中写的新值在下一次播放时生效。

### 写错时

- 负数：抛 `RangeError`：`duration: expected a number not less than 0, got -1`。
- 不是有限的数（`'long'`、`NaN`、`Infinity`）：抛 `TypeError`，比如 `duration: expected a finite number, got "long"`。
- 抛了之后值不变。字符串里的数照常转换：`'250'` 得到 250。

## 示例

```js
const fade = new ValueAnimator({ values: [0, 1] });
console.log(fade.duration);
fade.duration = 1000;
console.log(fade.duration);
```

**结果**：控制台先输出 `300`，再输出 `1000`。

## 对应的 Android API

`ValueAnimator.setDuration(long)` 和 `getDuration()`。Java 的 setter 返回 animator 本身用来链式调用，JS 里是一个属性。

## 参见

- [`startDelay`](startdelay.md)：开始之前等多久
- [`repeatCount`](repeatcount.md)：重复几遍
