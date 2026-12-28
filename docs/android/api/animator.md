---
type: reference
native: android.animation.Animator
status: partial
---

# `Animator`

**`Animator`** 表示一个能反复播放的动画：在一段时间里按一条速度曲线算出一串值。它管开始、取消、跳到终点、暂停和继续，并在这些时刻派发事件。

`Animator` 是抽象类，用的是它的两个子类：

- [`ValueAnimator`](value-animator.md)：在一段时间里算出一串数或颜色，在 `update` 事件里读当前的值，自己决定拿它做什么。
- [`ObjectAnimator`](object-animator.md)：在一段时间里改一个视图的一个属性。

一个 animator 建好之后可以播放很多次，每播完一次派发一次 `end`，所以它的结束用事件通知。只播一次、只改视图属性的动画，用 [`view.animate()`](view.md#实例方法)，它返回一个 `Promise`。

animator 和页面无关：建出来就能读写、能播放，不分自由和挂上。只有 `ObjectAnimator` 要求它的目标视图在页面上才能开始播放。

**继承关系**：[`EventTarget`](event-target.md) → `Animator`

怎么用它们做动画，见指南[让视图动起来](../guides/animation.md)。

## 构造函数

不能用 `new` 创建。`new Animator()` 抛 `TypeError`：

```
Illegal constructor: Animator is abstract and cannot be constructed; use ValueAnimator or ObjectAnimator
```

建 [`ValueAnimator`](value-animator.md) 或 [`ObjectAnimator`](object-animator.md)。

## 实例方法

| 方法 | 说明 |
| --- | --- |
| [`start()`](animator/start.md) | 从头开始播放 |
| [`cancel()`](animator/cancel.md) | 停在当前的值，派发 `cancel` 和 `end` |
| [`end()`](animator/end.md) | 直接跳到终点，派发 `end` |
| [`pause()`](animator/pause.md) | 暂停 |
| [`resume()`](animator/resume.md) | 从暂停的地方继续 |

`ValueAnimator` 还有 [`reverse()`](value-animator/reverse.md)：倒着播回起点。

## 事件

| 事件 | 什么时候派发 |
| --- | --- |
| [`start`](animator/start-event.md) | 一次播放开始 |
| [`end`](animator/end-event.md) | 一次播放结束：播到头、跳到终点或被取消 |
| [`cancel`](animator/cancel-event.md) | 被取消，紧接着派发 `end` |
| [`repeat`](animator/repeat-event.md) | 开始重复下一遍 |
| [`pause`](animator/pause-event.md) | 暂停了 |
| [`resume`](animator/resume-event.md) | 从暂停中继续了 |
| [`update`](animator/update-event.md) | 算出了这一帧的值 |

## 事件的顺序

事件对象都是普通的 [`Event`](event.md)，`target` 是这个 animator，不能取消。事件在事情发生之后派发，不在 `start()` 这些方法里当场派发：调完 `start()`，下一行代码执行时还没有收到 `start`。

| 怎么播的 | 收到的事件 |
| --- | --- |
| 播到头 | `start`、若干次 `update`、`end` |
| 重复一遍（`repeatCount` 是 1） | `start`、`repeat`、`end` |
| 播放中调 `cancel()` | `start`、`cancel`、`end` |
| 没开始就调 `end()` | `start`、`end` |
| 播放中调 `pause()`、再调 `resume()` | `pause`、`resume` |

只听 `end` 就能知道每一次播放结束了。要分清是播到头还是被取消，同时听 `cancel`：`cancel` 总在同一次的 `end` 之前到。

## 播放中不需要保存引用

正在播放的 animator 不会被回收：没有变量引用它，它也会播完并派发 `end`。播完之后，没有引用的 animator 会被自动回收。

## 示例

```js
const fade = new ValueAnimator({ values: [0, 1], duration: 200 });
fade.addEventListener('start', () => { console.log('开始'); });
fade.addEventListener('end', () => { console.log('结束'); });
fade.start();
```

**结果**：控制台先输出 `开始`，大约 200 毫秒后输出 `结束`。

## 对应的 Android API

| Java | JS |
| --- | --- |
| `animator.addListener(new AnimatorListenerAdapter() { … })` | `animator.addEventListener('start' / 'end' / 'cancel' / 'repeat', …)` |
| `animator.addPauseListener(…)` | `animator.addEventListener('pause' / 'resume', …)` |
| `valueAnimator.addUpdateListener(…)` | `animator.addEventListener('update', …)` |
| `animator.start()`、`cancel()`、`end()`、`pause()`、`resume()` | 同名的方法 |

Java 的 `onAnimationEnd(Animator animation, boolean isReverse)` 这类带参数的回调，在 JS 里是不带数据的事件：要知道状态，读 animator 的属性。

## 参见

- [`ValueAnimator`](value-animator.md)、[`ObjectAnimator`](object-animator.md)：能建出来用的两个子类
- [`View.animate()`](view.md#实例方法)：只播一次的视图动画，返回 `Promise`
- [让视图动起来](../guides/animation.md)
