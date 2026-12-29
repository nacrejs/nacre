---
type: reference
native: android.animation.ValueAnimator
status: partial
---

# `ValueAnimator`

**`ValueAnimator`** 表示一个在一段时间里算出一串值的动画：从 [`values`](value-animator/values.md) 的第一个值变到最后一个值，每一帧算出当前的值，派发一次 [`update`](animator/update-event.md)。值可以是数，也可以是颜色。

它不直接改任何东西。在 `update` 的监听器里读 [`animatedValue`](value-animator/animatedvalue.md)，自己决定拿这个值做什么：改文字、改颜色、改几个视图的属性。只改一个视图的一个属性，用它的子类 [`ObjectAnimator`](object-animator.md) 更省事；只播一次、只改视图属性，用 [`view.animate()`](view.md#实例方法)。

`ValueAnimator` 用 options 创建。它的设置（时长、延迟、速度曲线、重复）都是可以读写的属性，读回的是写进去的值；播放中的读数（当前的值、进度、是否在播）由系统给出，只读。同一个 `ValueAnimator` 可以反复播放，播完、取消都派发 [`end`](animator/end-event.md)。

它和页面无关：建出来就能读写、能播放，不需要放进页面。

**继承关系**：[`EventTarget`](event-target.md) → [`Animator`](animator.md) → `ValueAnimator`

怎么用它做动画，见指南[让视图动起来](../guides/animation.md)。

## 构造函数

[`ValueAnimator()`](value-animator/constructor.md)

用一个 options 对象创建，`values` 必须给。

## 实例属性

设置：

| 属性 | 说明 |
| --- | --- |
| [`values`](value-animator/values.md) | 依次经过的值：一串数，或一串颜色 |
| [`duration`](value-animator/duration.md) | 播一遍用多久，毫秒 |
| [`startDelay`](value-animator/startdelay.md) | 开始之前等多久，毫秒 |
| [`interpolator`](value-animator/interpolator.md) | 速度曲线 |
| [`repeatCount`](value-animator/repeatcount.md) | 播完第一遍之后再重复几遍 |
| [`repeatMode`](value-animator/repeatmode.md) | 重复时从头播还是倒着播 |

播放中的读数：

| 属性 | 说明 |
| --- | --- |
| [`animatedValue`](value-animator/animatedvalue.md) <small>只读</small> | 当前的值 |
| [`animatedFraction`](value-animator/animatedfraction.md) <small>只读</small> | 当前的进度，经过了速度曲线 |
| [`currentPlayTime`](value-animator/currentplaytime.md) | 播到了第几毫秒；写它跳到那一刻 |
| [`isRunning`](value-animator/isrunning.md) <small>只读</small> | 是不是正在播（等延迟时不算） |
| [`isStarted`](value-animator/isstarted.md) <small>只读</small> | 是不是开始了还没结束（等延迟时也算） |
| [`isPaused`](value-animator/ispaused.md) <small>只读</small> | 是不是暂停着 |

## 实例方法

还继承 [`Animator`](animator.md) 的 [`start()`](animator/start.md)、[`cancel()`](animator/cancel.md)、[`end()`](animator/end.md)、[`pause()`](animator/pause.md)、[`resume()`](animator/resume.md)。

| 方法 | 说明 |
| --- | --- |
| [`reverse()`](value-animator/reverse.md) | 倒着播回起点 |

## 事件

都继承自 [`Animator`](animator.md)：

| 事件 | 什么时候派发 |
| --- | --- |
| [`start`](animator/start-event.md) | 一次播放开始 |
| [`update`](animator/update-event.md) | 算出了这一帧的值 |
| [`repeat`](animator/repeat-event.md) | 开始重复下一遍 |
| [`end`](animator/end-event.md) | 一次播放结束 |
| [`cancel`](animator/cancel-event.md) | 被取消，紧接着派发 `end` |
| [`pause`](animator/pause-event.md)、[`resume`](animator/resume-event.md) | 暂停了、继续了 |

## 示例

### 让一个数字涨上去

从空白 App 开始，页面出现后让金额在 1 秒里从 0 涨到 1280。

```js
application.addEventListener('activitycreate', (e) => {
  const amount = new TextView(e.activity);
  amount.setTextSize(0, 80);
  amount.text = '0';
  e.activity.setContentView(amount);

  const count = new ValueAnimator({ values: [0, 1280], duration: 1000 });
  count.addEventListener('update', () => {
    const value = count.animatedValue;
    if (typeof value === 'number') amount.text = String(Math.round(value));
  });
  count.start();
});
```

**效果**：页面出现后，数字从 0 开始涨，先慢后快再慢，1 秒后停在 `1280`。

### 在两种颜色之间渐变

```js
application.addEventListener('activitycreate', (e) => {
  const title = new TextView(e.activity);
  title.text = '颜色渐变';
  e.activity.setContentView(title);

  const tint = new ValueAnimator({ values: ['#3366cc', '#cc3366'], duration: 800 });
  tint.addEventListener('update', () => {
    const color = tint.animatedValue;
    if (typeof color === 'string') title.setTextColor(Color.parseColor(color));
  });
  tint.start();
});
```

**效果**：页面出现后，文字颜色在 0.8 秒里从蓝色渐变到洋红色。

## 对应的 Android API

| Java | JS |
| --- | --- |
| `ValueAnimator.ofFloat(0f, 1280f)` | `new ValueAnimator({ values: [0, 1280] })` |
| `ValueAnimator.ofArgb(0xFF3366CC, 0xFFCC3366)` | `new ValueAnimator({ values: ['#3366cc', '#cc3366'] })` |
| `animator.setDuration(1000)` | `animator.duration = 1000`，或者构造时给 `duration` |
| `animator.setInterpolator(new LinearInterpolator())` | `animator.interpolator = new LinearInterpolator()` |
| `animator.setRepeatCount(ValueAnimator.INFINITE)` | `animator.repeatCount = Infinity` |
| `animator.setRepeatMode(ValueAnimator.REVERSE)` | `animator.repeatMode = 'reverse'` |
| `animator.getAnimatedValue()` | `animator.animatedValue` |
| `animator.setCurrentPlayTime(150)` | `animator.currentPlayTime = 150` |
| `ValueAnimator.getDurationScale()` | [`application.animatorDurationScale`](application.md#实例属性) |

## 参见

- [`Animator`](animator.md)：开始、取消、事件的顺序
- [`ObjectAnimator`](object-animator.md)：直接改一个视图的属性
- [`BaseInterpolator`](base-interpolator.md)：速度曲线
- [让视图动起来](../guides/animation.md)
