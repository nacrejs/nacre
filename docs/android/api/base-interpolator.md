---
type: reference
native: android.view.animation.BaseInterpolator
status: partial
---

# `BaseInterpolator`

**`BaseInterpolator`** 是插值器的基类。插值器表示动画的速度曲线：它把时间的进度换成值的进度。时间的进度从 0 均匀地走到 1，值的进度按曲线变化，可以先慢后快、先快后慢、冲过头再回来。

插值器用在三个地方：[`ValueAnimator`](value-animator.md) 和 [`ObjectAnimator`](object-animator.md) 的 [`interpolator`](value-animator/interpolator.md) 属性，以及 [`view.animate()`](view.md#实例方法) 的 `interpolator` 选项。这三处不给插值器（写 `null`）时，用 Android 默认的曲线：先加速后减速。

插值器建出来就不能改，没有可读的属性：要换参数，建一个新的。同一个插值器可以同时给几个动画用。插值器和页面无关，建出来就能用。

**继承关系**：`BaseInterpolator`

## 构造函数

不能用 `new` 创建。`new BaseInterpolator()` 抛 `TypeError`：

```
Illegal constructor: BaseInterpolator is abstract and cannot be constructed; use LinearInterpolator, PathInterpolator or another interpolator
```

建下面的子类：

| 类 | 曲线 |
| --- | --- |
| [`LinearInterpolator`](linear-interpolator.md) | 匀速 |
| [`AccelerateInterpolator`](accelerate-interpolator.md) | 越来越快 |
| [`DecelerateInterpolator`](decelerate-interpolator.md) | 越来越慢 |
| [`AccelerateDecelerateInterpolator`](accelerate-decelerate-interpolator.md) | 先加速后减速 |
| [`AnticipateInterpolator`](anticipate-interpolator.md) | 先往回退一点，再向前 |
| [`OvershootInterpolator`](overshoot-interpolator.md) | 冲过终点，再回来 |
| [`AnticipateOvershootInterpolator`](anticipate-overshoot-interpolator.md) | 先往回退，冲过终点，再回来 |
| [`BounceInterpolator`](bounce-interpolator.md) | 到终点时弹几下 |
| [`CycleInterpolator`](cycle-interpolator.md) | 按正弦来回摆动 |
| [`PathInterpolator`](path-interpolator.md) | 按一条三次贝塞尔曲线，和 CSS 的 `cubic-bezier()` 一样 |

## 实例方法

| 方法 | 说明 |
| --- | --- |
| [`getInterpolation()`](base-interpolator/getinterpolation.md) | 给一个时间的进度，算出值的进度 |

## 继承插值器

JS 的类可以继承这些子类，比如 `class Ease extends LinearInterpolator {}`，`new Ease()` 用起来和 `LinearInterpolator` 一样。继承只在 JS 这一层：在子类里覆写 `getInterpolation()`，只影响 JS 自己调它的结果，动画的曲线不变。要自定义曲线，用 [`PathInterpolator`](path-interpolator.md)。直接继承 `BaseInterpolator` 的类也不能 `new`。见[原生类](native-classes.md#继承与自定义数据)。

## 示例

```js
const curves = {
  linear: new LinearInterpolator(),
  accelerate: new AccelerateInterpolator(),
  decelerate: new DecelerateInterpolator(),
};
for (const [name, curve] of Object.entries(curves)) {
  console.log(name, curve.getInterpolation(0.5));
}
```

**结果**：控制台依次输出 `linear 0.5`、`accelerate 0.25`、`decelerate 0.75`。时间过了一半时，匀速的走了一半，越来越快的只走了四分之一，越来越慢的已经走了四分之三。

## 对应的 Android API

`android.view.animation.BaseInterpolator`，实现了 `TimeInterpolator`。动画的 `interpolator` 只收这里列出的类的实例，不收函数。可选的构造参数写成 options 对象：Java 的 `new AccelerateInterpolator(2f)` 写成 `new AccelerateInterpolator({ factor: 2 })`。

## 参见

- [`ValueAnimator` 的 `interpolator`](value-animator/interpolator.md)
- [`View.animate()`](view.md#实例方法)
- [让视图动起来](../guides/animation.md#改变速度曲线)
