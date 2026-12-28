---
type: reference
native: "android.animation.ValueAnimator#getAnimatedValue"
---

# `ObjectAnimator`：`animatedValue` 属性

**`animatedValue`** 只读属性是动画当前要设给目标属性的值，用这个属性的单位。

## 值

数，或者 `null`。

- 可读：是。每次读都是系统此刻的值。
- 可写：否。给它赋值抛 `TypeError`。
- 单位和 [`propertyName`](propertyname.md) 表里的一样：长度是 `px`，角度是度。
- 第一次开始播放（或者第一次写 `currentPlayTime`）之前是 `null`。
- 浮点属性按 32 位浮点数算，读到的可能和十进制的数有微小浮点误差。

## 示例

```js
application.addEventListener('activitycreate', (e) => {
  const box = new TextView(e.activity);
  e.activity.setContentView(box);

  const slide = new ObjectAnimator({ target: box, propertyName: 'translationX', values: [0, 80] });
  console.log(slide.animatedValue);
  slide.addEventListener('end', () => { console.log(slide.animatedValue, box.translationX); });
  slide.start();
});
```

**结果**：控制台先输出 `null`，动画播完后输出 `80` 附近的数和 `80`。

## 对应的 Android API

`ValueAnimator.getAnimatedValue()`。

## 参见

- [`ValueAnimator` 的 `animatedValue`](../value-animator/animatedvalue.md)
