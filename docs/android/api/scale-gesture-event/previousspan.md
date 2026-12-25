---
type: reference
native: "android.view.ScaleGestureDetector#getPreviousSpan"
---

# `ScaleGestureEvent`：`previousSpan` 属性

**`previousSpan`** 只读属性是上一步两根手指之间的距离，单位是 dp。

## 值

数，0 或更大。

- 可读：是。
- 可写：否。给它赋值抛 `TypeError`。
- 是上一个缩放事件时的 [`currentSpan`](currentspan.md)。
- 用 [`new ScaleGestureEvent()`](constructor.md) 创建时没给，是 `0`。

## 示例

```js
const area = new FrameLayout();
const scaler = new ScaleGestureDetector();
scaler.addEventListener('scale', (e) => {
  const change = e.currentSpan - e.previousSpan;
  console.log(change > 0 ? '张开了' : '捏拢了', Math.abs(change).toFixed(1), 'dp');
});
scaler.view = area;
```

**效果**：`area` 放进页面后，两根手指缩放时，每一步输出手指张开或捏拢了多少 dp。

## 对应的 Android API

`ScaleGestureDetector.getPreviousSpan()`。Java 是像素，这里换成了 dp。

## 参见

- [`ScaleGestureEvent`](../scale-gesture-event.md)
- [`scale`](../scale-gesture-detector/scale-event.md)
