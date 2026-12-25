---
type: reference
native: "android.view.ScaleGestureDetector#getCurrentSpan"
---

# `ScaleGestureEvent`：`currentSpan` 属性

**`currentSpan`** 只读属性是这一步两根手指之间的距离，单位是 dp。

## 值

数，0 或更大。

- 可读：是。
- 可写：否。给它赋值抛 `TypeError`。
- 两根手指缩放时是两根手指之间的距离。
- 快速缩放时由系统按第二下拖动的距离算出，不是真的两根手指的距离，也不等于 `currentSpanX`、`currentSpanY` 算出的斜边。在 Pixel 6（Android 17）上，往下拖 300 像素时最后读到约 225 dp。
- 用 [`new ScaleGestureEvent()`](constructor.md) 创建时没给，是 `0`。

## 示例

```js
const area = new FrameLayout();
const scaler = new ScaleGestureDetector();
scaler.addEventListener('scale', (e) => {
  console.log('手指相距', e.currentSpan.toFixed(1), 'dp，上一步是', e.previousSpan.toFixed(1), 'dp');
});
scaler.view = area;
```

**效果**：`area` 放进页面后，缩放时输出这一步和上一步的距离。

## 对应的 Android API

`ScaleGestureDetector.getCurrentSpan()`。Java 是像素，这里换成了 dp。

## 参见

- [`ScaleGestureEvent`](../scale-gesture-event.md)
- [`scale`](../scale-gesture-detector/scale-event.md)
