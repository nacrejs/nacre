---
type: reference
native: "android.view.WindowInsetsController#controlWindowInsetsAnimation"
---

# `WindowInsetsController`：`controlWindowInsetsAnimation()` 方法

**`controlWindowInsetsAnimation()`** 方法向系统请求由 JS 逐帧控制软键盘或系统栏的动画，返回一个 `Promise`，就绪时兑现一个 [`WindowInsetsAnimationController`](../window-insets-animation-controller.md)。

## 语法

```
controlWindowInsetsAnimation(types)
controlWindowInsetsAnimation(types, { duration, interpolator, signal })
```

### 参数

**`types`**

一个数组，放要控制哪几种边衬，每一项是下面之一，按 `String()` 转换：

| 名字 | 是什么 |
| --- | --- |
| `'statusBars'` | 状态栏 |
| `'navigationBars'` | 导航条 |
| `'captionBar'` | 标题栏 |
| `'systemBars'` | 上面三种 |
| `'ime'` | 软键盘 |

**`options.duration`**

结束动画时用的时长，毫秒，不小于 `-1`。不写或写 `null` 时是 `-1`（跟随手势，没有固定时长）。

**`options.interpolator`**

结束动画时用的速度曲线，一个[插值器](../base-interpolator.md)或 `null`。不写或写 `null` 时为线性插值。

**`options.signal`**

一个 [`AbortSignal`](../abort-signal.md) 或 `null`。就绪之前中止，返回的 `Promise` 以 `AbortError` 拒绝；就绪之后还在控制期间中止，取消这次控制并在控制器上派发 [`cancel`](../window-insets-animation-controller/cancel-event.md) 事件。

### 返回值

一个 `Promise<WindowInsetsAnimationController>`。

### 异常

不直接抛异常，出错时返回一个被拒绝的 `Promise`：

**`TypeError`**

- 没有传 `types`：`Failed to execute 'controlWindowInsetsAnimation' on 'WindowInsetsController': 1 argument required, but only 0 present.`
- `types` 不是数组，或其中有不在上表里的名字。
- `options` 不是对象，`duration` 不是有限的数，`interpolator` 不是 [`BaseInterpolator`](../base-interpolator.md)，或 `signal` 不是 [`AbortSignal`](../abort-signal.md)。

**`RangeError`**

- `duration` 小于 `-1`。

**`DOMException`**

- `InvalidStateError`：页面已经销毁。
- `AbortError`：系统拒绝或取消了这次控制请求（比如当前窗口没有焦点、没有可控制的输入法），或 `signal` 在就绪前中止。

## 示例

```js
application.addEventListener('activitycreate', async (e) => {
  const activity = e.activity;
  const controller = await activity.windowInsetsController.controlWindowInsetsAnimation(['ime']);
  const mid = (controller.hiddenStateInsets.bottom + controller.shownStateInsets.bottom) / 2;
  controller.setInsetsAndAlpha({ bottom: mid }, 0.5, 0.5);
  controller.finish(true);
});
```

**结果**：逐帧控制软键盘高度和透明度后收尾到显示状态。

## 对应的 Android API

`WindowInsetsController.controlWindowInsetsAnimation(int types, long durationMillis, Interpolator interpolator, CancellationSignal cancellationSignal, WindowInsetsAnimationControlListener listener)`。Java 的回调拆成了 `Promise`（`onReady` 兑现，`onCancelled(null)` 拒绝）和控制器上的 `finish`、`cancel` 事件。

## 参见

- [`WindowInsetsAnimationController`](../window-insets-animation-controller.md)
- [`hide()`](hide.md)、[`show()`](show.md)
