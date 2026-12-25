---
type: reference
native: "android.animation.ValueAnimator#getDurationScale"
---

# `Application`：`animatorDurationScale` 属性

**`animatorDurationScale`** 只读属性是系统的动画时长缩放：所有动画的时长都乘以这个数。

用户可以在两个地方改它：开发者选项里的「动画程序时长缩放」，和无障碍设置里的「移除动画」。打开「移除动画」时它是 0。

## 值

数，0 或更大。

- 可读：是。每次读都是系统此刻的值。
- 可写：否。给它赋值抛 `TypeError`。
- 没改过设置时是 `1`。
- 是 0 时，动画一开始就结束：[`view.animate()`](../view/animate.md) 马上兑现 `true`，属性直接到终点；[`ValueAnimator`](../value-animator.md)、[`ObjectAnimator`](../object-animator.md) 马上派发 `end`。[`requestAnimationFrame()`](../request-animation-frame.md) 不受影响，回调照样每一帧执行。
- 不是 0 时，动画实际的时长是 `duration` 乘以它，比如是 2 时 300 毫秒的动画用 600 毫秒。
- 用户改了设置时，`application` 上派发 [`animatordurationscalechange`](animatordurationscalechange-event.md)。

## 示例

```js
const reduced = application.animatorDurationScale === 0;
console.log(reduced ? '用户关掉了动画' : '动画时长缩放是 ' + application.animatorDurationScale);
```

**结果**：没改过设置时，控制台输出 `动画时长缩放是 1`。

用户关掉了动画时，靠逐帧计算（`requestAnimationFrame()`）的动画不会自动停，要自己判断：

```js
/** @param {View} view */
function showHint(view) {
  if (application.animatorDurationScale === 0) {
    view.alpha = 1;
    return;
  }
  void view.animate({ alpha: 1 }, { duration: 300 });
}
```

**效果**：用户打开了「移除动画」时，提示直接显示出来；没打开时淡入。`animate()` 在缩放是 0 时本来就会马上到终点，这里的判断只是说明写法。

## 对应的 Android API

`ValueAnimator.getDurationScale()`（Android 13 起），或者读系统设置 `Settings.Global.ANIMATOR_DURATION_SCALE`。JS 里两种版本都读这个属性。`ValueAnimator.areAnimatorsEnabled()` 写成 `application.animatorDurationScale !== 0`。

## 参见

- [`animatordurationscalechange`](animatordurationscalechange-event.md) 事件
- [`Application`](../application.md)
