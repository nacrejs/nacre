---
type: reference
---

# `TouchInterceptEvent`：`motionEvent` 属性

**`motionEvent`** 只读属性是容器触发拦截询问那一刻的触摸事件。

## 值

一个 [`MotionEvent`](../motion-event.md)，或者 `null`。

- 可读：是。
- 可写：否。给它赋值抛 `TypeError`。
- 运行时派发 [`touchintercept`](../view-group/touchintercept-event.md) 时，它不是 `null`。`pointers` 的 `x`、`y` 相对这个 [`ViewGroup`](../view-group.md) 自己的左上角，单位是 dp；也可以直接交给 [`VelocityTracker.addMovement()`](../velocity-tracker/addmovement.md)。
- 它的 `type` 是原生触摸动作对应的 `'touchstart'`、`'touchmove'`、`'touchend'` 或 `'touchcancel'`。
- 用 [`new TouchInterceptEvent()`](constructor.md) 创建时没给，是 `null`。

## 示例

```js
const panel = new LinearLayout();
const tracker = new VelocityTracker();
panel.addEventListener('touchintercept', (e) => {
  if (e.motionEvent !== null) tracker.addMovement(e.motionEvent);
});
```

**效果**：手指在子视图上移动但尚未被拦截期间，`panel` 也能持续收集原始坐标和速度样本。

## 对应的 Android API

`ViewGroup.onInterceptTouchEvent(MotionEvent ev)` 收到的 `ev` 参数。

## 参见

- [`MotionEvent`](../motion-event.md)
- [`ViewGroup`：`touchintercept` 事件](../view-group/touchintercept-event.md)
