---
type: reference
native: "android.view.ScaleGestureDetector.OnScaleGestureListener#onScale"
---

# `ScaleGestureDetector`：`scale` 事件

**`scale`** 事件在缩放时手指移动了派发，带着和上一步比放大或缩小了多少。

## 语法

```
scaler.addEventListener('scale', (event) => { })
```

## 事件对象

[`ScaleGestureEvent`](../scale-gesture-event.md)，最常用的字段：

**[`scaleFactor`](../scale-gesture-event/scalefactor.md)**

和上一步比的倍数：大于 1 是放大，小于 1 是缩小。把每一步的 `scaleFactor` 乘起来，是从开始缩放到现在的总倍数。

**[`focusX`](../scale-gesture-event/focusx.md)**、**[`focusY`](../scale-gesture-event/focusy.md)**

手势中心，相对识别器所在的视图，dp。

其余字段见 [`ScaleGestureEvent`](../scale-gesture-event.md)。

可以取消：`cancelable` 是 `true`，调用 `preventDefault()` 会取消宿主视图这次手势的默认按压态与点击。

## 什么时候派发

- 在 [`scalebegin`](scalebegin-event.md) 之后、[`scaleend`](scaleend-event.md) 之前，手指每移动一次派发一次。
- 快速缩放时往下拖是放大、往上拖是缩小。在 Pixel 6（Android 17）上，点一下、第二下按住往下拖 300 像素，收到 33 个 `scale`，`scaleFactor` 都大于 1，手势中心在按下的位置。
- 当场派发。识别器的 [`view`](view.md) 放进页面之后才派发。

## 示例

```js
const area = new FrameLayout();
const photo = new View();
area.addView(photo);
let zoom = 1;
const scaler = new ScaleGestureDetector();
scaler.addEventListener('scale', (e) => {
  zoom = Math.min(4, Math.max(1, zoom * e.scaleFactor));
  photo.scaleX = zoom;
  photo.scaleY = zoom;
});
scaler.view = area;
```

**效果**：`area` 放进页面后，缩放时 `photo` 跟着放大缩小，最小是原来的大小，最大 4 倍。

## 对应的 Android API

`ScaleGestureDetector.OnScaleGestureListener.onScale(detector)`，在回调里从识别器上读 `getScaleFactor()` 等。这里的数值在事件对象上。Java 的 `onScale` 返回 `false` 时，下一步的倍数从上一次返回 `true` 的那一步算起；这里不返回值，每一步的 `scaleFactor` 都相对上一步。

## 参见

- [`ScaleGestureEvent`：`scaleFactor`](../scale-gesture-event/scalefactor.md)
- [响应触摸和手势](../../guides/touch.md#双指缩放)
