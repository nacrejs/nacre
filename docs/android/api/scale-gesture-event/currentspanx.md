---
type: reference
native: "android.view.ScaleGestureDetector#getCurrentSpanX"
---

# `ScaleGestureEvent`：`currentSpanX` 属性

**`currentSpanX`** 只读属性是这一步两根手指在水平方向上的距离，单位是 dp。

## 值

数，0 或更大。

- 可读：是。
- 可写：否。给它赋值抛 `TypeError`。
- 两根手指缩放时，是它们横坐标之差的大小。
- 只想按水平方向缩放（比如拉宽一条时间轴）时，用 `currentSpanX / previousSpanX` 当这一步的倍数。
- 用 [`new ScaleGestureEvent()`](constructor.md) 创建时没给，是 `0`。

## 示例

```js
const area = new FrameLayout();
const timeline = new View();
area.addView(timeline);
const scaler = new ScaleGestureDetector();
scaler.addEventListener('scale', (e) => {
  if (e.previousSpanX > 0) {
    timeline.scaleX *= e.currentSpanX / e.previousSpanX;
  }
});
scaler.view = area;
```

**效果**：`area` 放进页面后，两根手指左右张开，`timeline` 只在水平方向拉宽。

## 对应的 Android API

`ScaleGestureDetector.getCurrentSpanX()`。Java 是像素，这里换成了 dp。

## 参见

- [`ScaleGestureEvent`](../scale-gesture-event.md)
- [`scale`](../scale-gesture-detector/scale-event.md)
