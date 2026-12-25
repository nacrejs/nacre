---
type: reference
native: android.view.animation.AnticipateOvershootInterpolator
status: partial
---

# `AnticipateOvershootInterpolator`

**`AnticipateOvershootInterpolator`** 表示先往回退、再冲过终点、最后回到终点的速度曲线。

它是 [`AnticipateInterpolator`](anticipate-interpolator.md) 和 [`OvershootInterpolator`](overshoot-interpolator.md) 拼起来的：前一半时间先往回退再向前，后一半时间冲过终点再回来。往回退和冲过头的幅度由 `tension × extraTension` 决定，默认是 2 × 1.5。在 0 时是 0，在 1 时是 1。

**继承关系**：[`BaseInterpolator`](base-interpolator.md) → `AnticipateOvershootInterpolator`

## 构造函数

[`AnticipateOvershootInterpolator()`](anticipate-overshoot-interpolator/constructor.md)

创建一个两头都超出的插值器，`tension`、`extraTension` 都可以不给。

## 实例方法

继承 [`BaseInterpolator`](base-interpolator.md) 的 [`getInterpolation()`](base-interpolator/getinterpolation.md)。没有可读的属性，建出来就不能改。

## 示例

```js
const both = new AnticipateOvershootInterpolator();
console.log(both.getInterpolation(0), both.getInterpolation(1));
console.log(both.getInterpolation(0.1) < 0, both.getInterpolation(0.9) > 1);
```

**结果**：控制台先输出 `0 1`，再输出 `true true`。

## 对应的 Android API

`new AnticipateOvershootInterpolator()`、`(float tension)` 和 `(float tension, float extraTension)`。JS 里两个参数都写在 options 里，可以只给其中一个。

## 参见

- [`BaseInterpolator`](base-interpolator.md)：全部插值器
- [让视图动起来](../guides/animation.md#改变速度曲线)
