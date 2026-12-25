---
type: reference
native: "android.view.WindowInsetsAnimation.Callback#onProgress"
---

# `WindowInsetsAnimationProgressEvent`：`animations` 属性

**`animations`** 只读属性是这一帧正在进行的窗口边衬动画。

## 值

一个冻结的数组，元素是 [`WindowInsetsAnimation`](../window-insets-animation.md)。

- 只读。给它赋值抛 `TypeError`；数组是冻结的，往里加、删、改元素也不行。
- 每个元素和这次动画的 `windowinsetsanimationprepare`、`windowinsetsanimationstart` 带来的 [`animation`](../window-insets-animation-event/animation.md) 是同一个对象。它的 [`fraction`](../window-insets-animation/fraction.md)、[`interpolatedFraction`](../window-insets-animation/interpolatedfraction.md)、[`alpha`](../window-insets-animation/alpha.md) 已经更新成这一帧的值。
- 页面上四个 `windowinsetsanimation…` 事件一个都没有监听器时，一次动画已经过了 `windowinsetsanimationstart`，这时才加监听器的，这次动画不在数组里，之后也收不到它的 `windowinsetsanimationend`。
- 用 [`new`](constructor.md) 创建时没给，是冻结的空数组。

在 Pixel 6（Android 17，Gboard）上，键盘弹出、收起时数组里只有一个元素，它的 `types` 是 `['ime']`。

## 示例

```js
application.addEventListener('activitycreate', (e) => {
  const activity = e.activity;
  activity.addEventListener('windowinsetsanimationprogress', (ev) => {
    for (const animation of ev.animations) {
      console.log(animation.types.join(','), animation.fraction.toFixed(2));
    }
  });
});
```

**结果**：放一个输入框在页面上，点它弹出键盘时，每一帧输出一行，比如 `ime 0.25`：在动的边衬和按时间走了多少。在 Pixel 6 上弹出一次输出 26 行。

## 对应的 Android API

`WindowInsetsAnimation.Callback.onProgress(WindowInsets insets, List<WindowInsetsAnimation> runningAnimations)` 的参数 `runningAnimations`。

## 参见

- [`windowInsets`](windowinsets.md)：这一帧的边衬
- [`WindowInsetsAnimation`](../window-insets-animation.md)
- [`windowinsetsanimationprogress`](../activity/windowinsetsanimationprogress-event.md)
