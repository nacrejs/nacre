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
- 单位和 [`propertyName`](propertyname.md) 表里的一样：长度是 dp，角度是度。
- 第一次开始播放（或者第一次写 `currentPlayTime`）之前是 `null`。
- 长度在系统里按像素算，换回 dp 之后可能和写的数差一点点。目标属性本身读回的值没有这个误差：一次播放结束时，属性在 JS 里读到的是 `values` 里写的那个数。

## 示例

```js
application.addEventListener('activitycreate', (e) => {
  const box = new TextView();
  e.activity.contentView = box;

  const slide = new ObjectAnimator({ target: box, propertyName: 'translationX', values: [0, 40] });
  console.log(slide.animatedValue);
  slide.addEventListener('end', () => { console.log(slide.animatedValue, box.translationX); });
  slide.start();
});
```

**结果**：控制台先输出 `null`，动画播完后输出 40 附近的一个数和 `40`。

## 对应的 Android API

`ValueAnimator.getAnimatedValue()`。Java 返回像素；JS 里换成了属性的单位。

## 参见

- [`ValueAnimator` 的 `animatedValue`](../value-animator/animatedvalue.md)
