---
type: reference
native: "android.animation.ObjectAnimator#setFloatValues"
---

# `ObjectAnimator`：`values` 属性

**`values`** 属性是目标属性依次经过的值，用这个属性的单位。

## 值

数的数组，至少有一个元素。

- 可读：是。读回的是写进去的数组的冻结副本；没再写过时，每次读到的是同一个数组。
- 可写：是。随时能写。播放中写的新值在下一次播放时生效。
- 默认值：没有，构造时必须给。
- 单位和 [`propertyName`](propertyname.md) 表里的一样：长度是 `px`，角度是度，`alpha` 是 0 到 1 的比例。
- 只有一个值：从属性现在的值动到它。
- 只收数，不收颜色。

### 写错时

- 和 [`ValueAnimator` 的 `values`](../value-animator/values.md#写错时) 一样：空数组抛 `RangeError`，不是数组、有 `NaN` 抛 `TypeError`。
- 是颜色字符串：抛 `TypeError`：`values: color strings are not accepted`。
- `propertyName` 是 `'alpha'` 时，有不在 0 到 1 之间的数：抛 `RangeError`：`values: alpha must be between 0 and 1`。
- 以上几种都保持原来的值。

## 示例

```js
application.addEventListener('activitycreate', (e) => {
  const box = new TextView(e.activity);
  box.text = '淡出到一半';
  e.activity.setContentView(box);

  const dim = new ObjectAnimator({ target: box, propertyName: 'alpha', values: [0.25], duration: 100 });
  dim.addEventListener('end', () => { console.log(box.alpha); });
  dim.start();
});
```

**结果**：`box` 从现在的不透明度 1 变到 0.25，然后控制台输出 `0.25`。

## 对应的 Android API

`ObjectAnimator.setFloatValues(float…)`、`setIntValues(int…)`。长度直接使用原生像素（`px`）。

## 参见

- [`propertyName`](propertyname.md)
- [`animatedValue`](animatedvalue.md)
