---
type: reference
native: "android.view.ScaleGestureDetector#getFocusX"
---

# `ScaleGestureEvent`：`focusX` 属性

**`focusX`** 只读属性是缩放手势中心的横坐标，相对识别器所在的视图，单位是 dp。

## 值

数，可以是小数。

- 可读：是。
- 可写：否。给它赋值抛 `TypeError`。
- 两根手指缩放时是两根手指的中点。
- 快速缩放时是第二下按下的位置。在 Pixel 6（Android 17）上，点在一个 411.4 dp 宽的视图正中，读到 205.7。
- 从识别器所在视图的左边量起，往右增大。
- 用 [`new ScaleGestureEvent()`](constructor.md) 创建时没给，是 `0`。

## 示例

```js
const area = new FrameLayout();
const scaler = new ScaleGestureDetector();
scaler.addEventListener('scalebegin', (e) => {
  console.log('以', e.focusX.toFixed(1), e.focusY.toFixed(1), '为中心缩放');
});
scaler.view = area;
```

**效果**：`area` 放进页面后，开始缩放时输出手势中心的位置。要让内容以手指为中心放大，把它作为缩放的中心点。

## 对应的 Android API

`ScaleGestureDetector.getFocusX()`。Java 是像素，这里换成了 dp。

## 参见

- [`ScaleGestureEvent`](../scale-gesture-event.md)
- [`scale`](../scale-gesture-detector/scale-event.md)
