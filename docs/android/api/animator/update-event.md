---
type: reference
native: "android.animation.ValueAnimator$AnimatorUpdateListener#onAnimationUpdate"
---

# `Animator`：`update` 事件

**`update`** 事件在 animator 播放中每算出一帧的值时派发。在监听器里读 [`animatedValue`](../value-animator/animatedvalue.md) 拿到这一帧的值。

## 语法

```
animator.addEventListener('update', (event) => { })
```

## 事件对象

[`Event`](../event.md)。`target` 是这个 animator，不能取消，不带别的数据。

## 什么时候派发

- 播放中每一帧派发一次。
- 最后一次 `update` 读到的是终点的值。
- 用线性的插值器（[`LinearInterpolator`](../linear-interpolator.md)）时，一次播放里依次读到的值单调变化。
- 在稍后派发。

## 示例

```js
application.addEventListener('activitycreate', (e) => {
  const label = new TextView(e.activity);
  label.setTextSize(0, 64);
  e.activity.setContentView(label);

  const count = new ValueAnimator({ values: [0, 500], duration: 1500, interpolator: new LinearInterpolator() });
  count.addEventListener('update', () => {
    const value = count.animatedValue;
    if (typeof value === 'number') label.text = String(Math.round(value));
  });
  count.start();
});
```

**效果**：页面出现后，数字在 1.5 秒里从 0 匀速涨到 500。

## 对应的 Android API

`ValueAnimator.addUpdateListener()` 和 `AnimatorUpdateListener.onAnimationUpdate()`。Java 的回调把 animator 当参数传进来，JS 里从 `event.target` 或者原来的变量读。

## 参见

- [`animatedValue`](../value-animator/animatedvalue.md)、[`animatedFraction`](../value-animator/animatedfraction.md)
- [`requestAnimationFrame()`](../request-animation-frame.md)：不需要一串值、只要每一帧执行代码时用它
