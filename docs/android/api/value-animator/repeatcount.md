---
type: reference
native: "android.animation.ValueAnimator#setRepeatCount"
---

# `ValueAnimator`：`repeatCount` 属性

**`repeatCount`** 属性是动画播完第一遍之后再重复几遍。

## 值

0 或更大的整数，或者 `Infinity`。

- 可读：是。
- 可写：是。随时能写，animator 不需要放进页面。
- 默认值：`0`：只播一遍。
- 小数向零取整：写 `2.9` 读回 `2`。
- `Infinity`：一直重复，不派发 `end`，直到调 [`cancel()`](../animator/cancel.md)。
- 每开始重复一遍，派发一次 [`repeat`](../animator/repeat-event.md)。
- 重复时从头播还是倒着播，由 [`repeatMode`](repeatmode.md) 决定。

### 写错时

- 负数：抛 `RangeError`：`repeatCount: expected a non-negative integer or Infinity`。
- 转不成数（`'infinite'`、`NaN`）：抛 `TypeError`：`repeatCount: expected a non-negative integer or Infinity`。无限次写 `Infinity`。
- 抛了之后值不变。

## 示例

```js
const blink = new ValueAnimator({ values: [1, 0], duration: 400 });
blink.repeatCount = Infinity;
blink.repeatMode = 'reverse';
blink.start();
console.log(blink.repeatCount);
```

**结果**：控制台输出 `Infinity`。动画一直重复，直到调 `blink.cancel()`。

## 对应的 Android API

`ValueAnimator.setRepeatCount(int)` 和 `getRepeatCount()`。Java 的 `ValueAnimator.INFINITE`（-1）写成 `Infinity`。

## 参见

- [`repeatMode`](repeatmode.md)
- [`repeat`](../animator/repeat-event.md) 事件
