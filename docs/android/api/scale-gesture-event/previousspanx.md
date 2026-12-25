---
type: reference
native: "android.view.ScaleGestureDetector#getPreviousSpanX"
---

# `ScaleGestureEvent`：`previousSpanX` 属性

**`previousSpanX`** 只读属性是上一步两根手指在水平方向上的距离，单位是 dp。

## 值

数，0 或更大。

- 可读：是。
- 可写：否。给它赋值抛 `TypeError`。
- 是上一个缩放事件时的 [`currentSpanX`](currentspanx.md)。
- 用 [`new ScaleGestureEvent()`](constructor.md) 创建时没给，是 `0`。

## 示例

```js
const area = new FrameLayout();
const scaler = new ScaleGestureDetector();
scaler.addEventListener('scale', (e) => {
  console.log('水平方向', e.previousSpanX.toFixed(1), '→', e.currentSpanX.toFixed(1), 'dp');
});
scaler.view = area;
```

**效果**：`area` 放进页面后，缩放时每一步输出水平方向上的距离从多少变成了多少。

## 对应的 Android API

`ScaleGestureDetector.getPreviousSpanX()`。Java 是像素，这里换成了 dp。

## 参见

- [`ScaleGestureEvent`](../scale-gesture-event.md)
- [`scale`](../scale-gesture-detector/scale-event.md)
