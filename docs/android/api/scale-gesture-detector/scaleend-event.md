---
type: reference
native: "android.view.ScaleGestureDetector.OnScaleGestureListener#onScaleEnd"
---

# `ScaleGestureDetector`：`scaleend` 事件

**`scaleend`** 事件在一次缩放结束时派发。

## 语法

```
scaler.addEventListener('scaleend', (event) => { })
```

## 事件对象

[`ScaleGestureEvent`](../scale-gesture-event.md)，带着结束那一刻的数值。

可以取消：`cancelable` 是 `true`，调用 `preventDefault()` 会取消宿主视图这次手势的默认按压态与点击。

## 什么时候派发

- 快速缩放：第二下抬起时派发。在 Pixel 6（Android 17）上实测，它是这次缩放的最后一个事件。
- 两根手指缩放：抬起一根手指、只剩一根时派发。
- 每次 [`scalebegin`](scalebegin-event.md) 之后有一个 `scaleend`。
- 当场派发。识别器的 [`view`](view.md) 放进页面之后才派发。

## 示例

```js
const area = new FrameLayout();
const photo = new View();
area.addView(photo);
const scaler = new ScaleGestureDetector();
scaler.addEventListener('scaleend', () => {
  if (photo.scaleX < 1) {
    photo.animate({ scaleX: 1, scaleY: 1 }, { duration: 200 });
  }
});
scaler.view = area;
```

**效果**：`area` 放进页面后，把 `photo` 缩到比原来小再松手，它用 0.2 秒弹回原来的大小。

## 对应的 Android API

`ScaleGestureDetector.OnScaleGestureListener.onScaleEnd(detector)`。

## 参见

- [`scalebegin`](scalebegin-event.md)、[`scale`](scale-event.md)
