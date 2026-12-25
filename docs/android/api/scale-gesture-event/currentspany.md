---
type: reference
native: "android.view.ScaleGestureDetector#getCurrentSpanY"
---

# `ScaleGestureEvent`：`currentSpanY` 属性

**`currentSpanY`** 只读属性是这一步两根手指在竖直方向上的距离，单位是 dp。

## 值

数，0 或更大。

- 可读：是。
- 可写：否。给它赋值抛 `TypeError`。
- 两根手指缩放时，是它们纵坐标之差的大小。
- 只想按竖直方向缩放时，用 `currentSpanY / previousSpanY` 当这一步的倍数。
- 用 [`new ScaleGestureEvent()`](constructor.md) 创建时没给，是 `0`。

## 示例

```js
const area = new FrameLayout();
const chart = new View();
area.addView(chart);
const scaler = new ScaleGestureDetector();
scaler.addEventListener('scale', (e) => {
  if (e.previousSpanY > 0) {
    chart.scaleY *= e.currentSpanY / e.previousSpanY;
  }
});
scaler.view = area;
```

**效果**：`area` 放进页面后，两根手指上下张开，`chart` 只在竖直方向拉高。

## 对应的 Android API

`ScaleGestureDetector.getCurrentSpanY()`。Java 是像素，这里换成了 dp。

## 参见

- [`ScaleGestureEvent`](../scale-gesture-event.md)
- [`scale`](../scale-gesture-detector/scale-event.md)
