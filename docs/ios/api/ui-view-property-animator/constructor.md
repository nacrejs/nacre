---
type: reference
native: "-[UIViewPropertyAnimator initWithDuration:timingParameters:]"
---

# `UIViewPropertyAnimator()` 构造函数

**`UIViewPropertyAnimator()`** 构造函数创建一个还没开始的动画。

## 语法

```
new UIViewPropertyAnimator(duration)
new UIViewPropertyAnimator(duration, { curve[, animations] })
new UIViewPropertyAnimator(duration, { controlPoint1, controlPoint2[, animations] })
new UIViewPropertyAnimator(duration, { dampingRatio[, animations] })
new UIViewPropertyAnimator(duration, { timingParameters[, animations] })
```

### 参数

**`duration`**

动画的时长，单位是秒。按数转换（`Number()`）。

速度曲线有四种给法，选一种。都不给时是 `curve: 'easeInOut'`。

**`options.curve`**

系统自带的四条速度曲线之一：

| 取值 | 效果 |
| --- | --- |
| `'easeInOut'` | 开头和结尾慢，中间快 |
| `'easeIn'` | 开头慢，之后加速 |
| `'easeOut'` | 开头快，结尾减速 |
| `'linear'` | 全程匀速 |

**`options.controlPoint1`**、**`options.controlPoint2`**

一条三次贝塞尔速度曲线的两个控制点，[`CGPoint`](../cg-point.md) 或者字段齐全的普通对象。曲线从 (0, 0) 到 (1, 1)，横轴是时间的比例，纵轴是进度的比例。两个必须一起给。

**`options.dampingRatio`**

弹簧的阻尼比，0 到 1 的比例：1 不回弹，越小回弹越多。给了它就是弹簧曲线，初速度是 0。

**`options.timingParameters`**

一个速度曲线对象：[`UICubicTimingParameters`](../ui-cubic-timing-parameters.md) 或 [`UISpringTimingParameters`](../ui-spring-timing-parameters.md)。要带初速度的弹簧用这种给法。

**`options.animations`**

函数，可选。在里面改视图的属性。和建好之后调 [`addAnimations()`](addanimations.md) 一样：**先存着，不执行**，动画开始时才执行（实测）。

### 返回值

新建的 `UIViewPropertyAnimator`，[`state`](state.md) 是 `'inactive'`（实测）。

### 异常

**`TypeError`**

| 情况 | 报错 |
| --- | --- |
| `duration` 转不出有限的数 | `duration must be a finite number, got "abc"` |
| 速度曲线给了不止一种 | `UIViewPropertyAnimator: give the curve one way only, got curve and dampingRatio` |
| `curve` 不认识 | `curve has no value "bounce"; expected one of: …`，后面列出全部取值 |
| 控制点只给了一个 | `UIViewPropertyAnimator: controlPoint1, controlPoint2 go together; controlPoint2 is missing` |
| 控制点不是点 | `controlPoint1 needs an object with all of: x, y` |
| `dampingRatio` 转不出有限的数 | `dampingRatio must be a finite number, got "x"` |
| `timingParameters` 不是速度曲线对象 | `timingParameters needs a UICubicTimingParameters or a UISpringTimingParameters, got an object` |
| `animations` 不是函数 | `UIViewPropertyAnimator: animations must be a function` |

**`RangeError`**

- `duration` 是负数：`duration must not be negative, got -1`。
- 系统不接受 `dampingRatio` 的值：`dampingRatio: the system refused (…)`，括号里是系统给的原因（注：传入 `-0.5` 时系统不抛异常并照常创建，具体哪些非法值会被拒绝**未在模拟器验证**）。

## 示例

```js
const box = new UIView();
const animator = new UIViewPropertyAnimator(0.5, {
  dampingRatio: 0.6,
  animations() { box.transform = CGAffineTransform.scale(1.5); },
});
console.log(animator.state, animator.duration);
animator.startAnimation();
```

**效果**：控制台输出 `inactive 0.5`。之后方块放大到 1.5 倍，超过一点再回来。**屏幕上的样子未在模拟器验证。**

## 对应的 iOS API

| ObjC | JS |
| --- | --- |
| `initWithDuration:curve:animations:` | `new UIViewPropertyAnimator(d, { curve, animations })` |
| `initWithDuration:controlPoint1:controlPoint2:animations:` | `new UIViewPropertyAnimator(d, { controlPoint1, controlPoint2, animations })` |
| `initWithDuration:dampingRatio:animations:` | `new UIViewPropertyAnimator(d, { dampingRatio, animations })` |
| `initWithDuration:timingParameters:` | `new UIViewPropertyAnimator(d, { timingParameters })` |

四个初始化方法在 JS 里是同一个构造函数，速度曲线按给了哪个选项区分。`initWithDuration:timingParameters:` 没有 `animations` 参数，这里也可以给。

## 参见

- [`runningPropertyAnimatorWithDuration()`](runningpropertyanimatorwithduration.md)：建好马上开始
- [`startAnimation()`](startanimation.md)
