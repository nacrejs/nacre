---
type: reference
native: "android.view.ScaleGestureDetector#getEventTime"
---

# `ScaleGestureEvent`：`eventTime` 属性

**`eventTime`** 只读属性是这一步发生的时刻，单位是毫秒，和 `performance.now()` 用同一个时钟。

## 值

数。

- 可读：是。
- 可写：否。给它赋值抛 `TypeError`。
- 是手指这一刻在屏幕上的时刻，不是回调执行的时刻；事件同步派发，回调执行时 `performance.now()` 略大于或等于它。在 Pixel 6（Android 17）上实测，它在验收脚本发出触摸请求之后、回调执行之前。
- 和 `performance.now()`、[`MotionEvent`](../motion-event.md) 的 `eventTime` 是同一个时钟，可以直接相减。
- 用 [`new ScaleGestureEvent()`](constructor.md) 创建时没给，是 `0`。

## 示例

```js
const area = new FrameLayout();
const scaler = new ScaleGestureDetector();
let began = 0;
scaler.addEventListener('scalebegin', (e) => {
  began = e.eventTime;
});
scaler.addEventListener('scaleend', (e) => {
  console.log('这次缩放用了', Math.round(e.eventTime - began), '毫秒');
});
scaler.view = area;
```

**效果**：`area` 放进页面后，每次缩放结束时输出这次缩放用了多久。

## 对应的 Android API

`ScaleGestureDetector.getEventTime()`。Java 的时刻是 `SystemClock.uptimeMillis()` 的时钟；这里换成了 `performance.now()` 的时钟。

## 参见

- [`ScaleGestureEvent`](../scale-gesture-event.md)
- [`scale`](../scale-gesture-detector/scale-event.md)
