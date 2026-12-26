---
type: reference
native: "android.view.ScaleGestureDetector.OnScaleGestureListener#onScaleBegin"
---

# `ScaleGestureDetector`：`scalebegin` 事件

**`scalebegin`** 事件在识别器认出开始缩放时派发，每次缩放手势派发一次。

## 语法

```
scaler.addEventListener('scalebegin', (event) => { })
```

## 事件对象

[`ScaleGestureEvent`](../scale-gesture-event.md)，带着开始那一刻的数值：

| 字段 | 含义 |
| --- | --- |
| [`focusX`](../scale-gesture-event/focusx.md)、[`focusY`](../scale-gesture-event/focusy.md) | 手势中心，相对识别器所在的视图，dp |
| [`currentSpan`](../scale-gesture-event/currentspan.md) 等 | 两根手指现在相距多远，dp |
| [`scaleFactor`](../scale-gesture-event/scalefactor.md) | 和上一步比的倍数 |
| [`eventTime`](../scale-gesture-event/eventtime.md) | 时刻，毫秒 |

可以取消：`cancelable` 是 `true`，调用 `preventDefault()` 会取消宿主视图这次手势的默认按压态与点击。

## 什么时候派发

- 两根手指按在视图上、开始张开或捏拢时派发。
- 快速缩放（[`isQuickScaleEnabled`](isquickscaleenabled.md) 是 `true`）：点一下，第二下按住开始拖动时派发。在 Pixel 6（Android 17）上实测，它是这次缩放的第一个事件。
- 之后是若干个 [`scale`](scale-event.md)，最后是一个 [`scaleend`](scaleend-event.md)。
- 当场派发。识别器的 [`view`](view.md) 放进页面之后才派发。

## 示例

```js
const area = new FrameLayout();
const photo = new View();
area.addView(photo);
/** @type {number} */
let startScale = 1;
const scaler = new ScaleGestureDetector();
scaler.addEventListener('scalebegin', () => {
  startScale = photo.scaleX;
  console.log('开始缩放，现在是', startScale, '倍');
});
scaler.view = area;
```

**效果**：`area` 放进页面后，每次开始缩放时，控制台输出 `photo` 现在的倍数。

## 对应的 Android API

`ScaleGestureDetector.OnScaleGestureListener.onScaleBegin(detector)`。Java 返回 `false` 可以不开始这次缩放；这里当场派发，调用 `preventDefault()` 可取消宿主默认触摸处理。

## 参见

- [`scale`](scale-event.md)、[`scaleend`](scaleend-event.md)
- [`ScaleGestureEvent`](../scale-gesture-event.md)
