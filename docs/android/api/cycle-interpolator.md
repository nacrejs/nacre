---
type: reference
native: android.view.animation.CycleInterpolator
status: partial
---

# `CycleInterpolator`

**`CycleInterpolator`** 表示按正弦来回摆动的速度曲线。

曲线是 sin(2π × cycles × t)，`t` 是时间的进度，`cycles` 是摆几个来回。值在 −1 和 1 之间来回，`cycles` 是整数时在 0 和 1 处都是 0。

值的进度是 1 时取终点的值，是 −1 时取终点关于起点对称的值。所以用它做动画，属性在起点两侧来回摆，最后回到起点：适合做「输错了摇一摇」。

**继承关系**：[`BaseInterpolator`](base-interpolator.md) → `CycleInterpolator`

## 构造函数

[`CycleInterpolator()`](cycle-interpolator/constructor.md)

创建一个来回摆动的插值器，`cycles` 必须给。

## 实例方法

继承 [`BaseInterpolator`](base-interpolator.md) 的 [`getInterpolation()`](base-interpolator/getinterpolation.md)。没有可读的属性，建出来就不能改。

## 示例

```js
application.addEventListener('activitycreate', (e) => {
  const field = new TextView(e.activity);
  field.text = '密码不对';
  e.activity.setContentView(field);

  const shake = new ObjectAnimator({
    target: field,
    propertyName: 'translationX',
    values: [0, 24],
    duration: 400,
    interpolator: new CycleInterpolator(3),
  });
  shake.start();
});
```

**效果**：页面出现后，「密码不对」左右摇 3 下，每次偏离原位置 24 px，最后回到原位置。

## 对应的 Android API

`new CycleInterpolator(float cycles)`。

## 参见

- [`BaseInterpolator`](base-interpolator.md)：全部插值器
- [让视图动起来](../guides/animation.md#改变速度曲线)
