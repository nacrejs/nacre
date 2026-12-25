---
type: reference
native: "android.view.ScaleGestureDetector#getFocusY"
---

# `ScaleGestureEvent`：`focusY` 属性

**`focusY`** 只读属性是缩放手势中心的纵坐标，相对识别器所在的视图，单位是 dp。

## 值

数，可以是小数。

- 可读：是。
- 可写：否。给它赋值抛 `TypeError`。
- 两根手指缩放时是两根手指的中点。
- 快速缩放时是第二下按下的位置。
- 从识别器所在视图的顶边量起，往下增大。
- 用 [`new ScaleGestureEvent()`](constructor.md) 创建时没给，是 `0`。

## 示例

```js
const area = new FrameLayout();
const scaler = new ScaleGestureDetector();
scaler.addEventListener('scale', (e) => {
  console.log(e.focusY < 200 ? '在上半部分缩放' : '在下半部分缩放');
});
scaler.view = area;
```

**效果**：`area` 放进页面后，缩放时按手势中心离顶边是否在 200 dp 以内，输出在哪一部分。

## 对应的 Android API

`ScaleGestureDetector.getFocusY()`。Java 是像素，这里换成了 dp。

## 参见

- [`ScaleGestureEvent`](../scale-gesture-event.md)
- [`scale`](../scale-gesture-detector/scale-event.md)
