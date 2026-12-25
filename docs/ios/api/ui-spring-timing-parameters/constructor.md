---
type: reference
native: "-[UISpringTimingParameters initWithDampingRatio:initialVelocity:]"
---

# `UISpringTimingParameters()` 构造函数

**`UISpringTimingParameters()`** 构造函数创建一条弹簧速度曲线。

## 语法

```
new UISpringTimingParameters()
new UISpringTimingParameters({ dampingRatio[, initialVelocity] })
new UISpringTimingParameters({ mass, stiffness, damping[, initialVelocity] })
new UISpringTimingParameters({ duration, bounce[, initialVelocity] })
```

### 参数

三种写法选一种。都不给时是系统默认的弹簧。

**`options.dampingRatio`**

阻尼比，0 到 1 的比例：1 不回弹，越小回弹越多。

**`options.mass`**、**`options.stiffness`**、**`options.damping`**

按物理量描述弹簧：挂着的物体的质量、弹簧的刚度、阻尼系数。三个必须一起给。用这种写法时，动画用多长时间由弹簧决定，不看 `UIViewPropertyAnimator` 的时长。这一条来自 iOS 的文档定义。

**`options.duration`**、**`options.bounce`**

按感觉描述弹簧：`duration` 是大致的时长，单位是秒；`bounce` 是弹性，0 不回弹，越大回弹越多。两个必须一起给。

**`options.initialVelocity`**

可选，初速度，[`CGVector`](../cg-vector.md) 或者字段齐全的普通对象 `{ dx, dy }`。单位是「每秒走完全程的几倍」，见 [`initialVelocity`](initialvelocity.md)。不给时是 (0, 0)（实测）。只能和上面三种写法之一一起给。

### 返回值

新建的 `UISpringTimingParameters`。

### 异常

**`TypeError`**

| 情况 | 报错 |
| --- | --- |
| 一种写法的几个值没给齐 | `UISpringTimingParameters: mass, stiffness, damping go together; damping is missing`（实测） |
| 两种写法一起给 | `UISpringTimingParameters: give the spring one way only, got dampingRatio and duration/bounce`（实测） |
| 只给了 `initialVelocity` | `UISpringTimingParameters: initialVelocity goes with dampingRatio, mass/stiffness/damping or duration/bounce`（实测） |
| 某个值转不出有限的数 | `dampingRatio must be a finite number, got "x"`（实测） |
| `initialVelocity` 缺字段 | `initialVelocity is missing dy, or it is not a finite number`（实测） |

**`RangeError`**

系统不接受这组值：`UISpringTimingParameters: the system refused (…)`，括号里是系统给的原因。

## 示例

```js
const a = new UISpringTimingParameters({ dampingRatio: 0.5, initialVelocity: { dx: 1, dy: 2 } });
const b = new UISpringTimingParameters({ mass: 1, stiffness: 100, damping: 10 });
const c = new UISpringTimingParameters({ duration: 0.5, bounce: 0.2 });
console.log(String(a.initialVelocity), String(b.initialVelocity), c.timingCurveType);
```

**结果**：输出 `CGVector(1, 2) CGVector(0, 0) spring`。

## 对应的 iOS API

`-[UISpringTimingParameters init]`、`initWithDampingRatio:`、`initWithDampingRatio:initialVelocity:`、`initWithMass:stiffness:damping:initialVelocity:`、`initWithDuration:bounce:`、`initWithDuration:bounce:initialVelocity:`，在 JS 里是同一个构造函数，按给了哪些选项区分。

## 参见

- [`initialVelocity`](initialvelocity.md)
- [`UIViewPropertyAnimator()`](../ui-view-property-animator/constructor.md)：只要阻尼比、不要初速度时，构造函数里直接给 `dampingRatio`
