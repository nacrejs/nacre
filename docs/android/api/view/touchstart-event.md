---
type: reference
native: "android.view.View#setOnTouchListener"
---

# `View`：`touchstart` 事件

**`touchstart`** 事件在手指按到视图上时派发。

## 语法

```
view.addEventListener('touchstart', (event) => { })
```

## 事件对象

一个 [`MotionEvent`](../motion-event.md)：

- [`pointers`](../motion-event/pointers.md)：屏幕上的每根手指，位置是相对这个视图的 [dp](../units.md)，也有相对屏幕的位置。
- [`actionIndex`](../motion-event/actionindex.md)：按下的是 `pointers` 里的哪一根。一根手指时是 `0`。
- [`downTime`](../motion-event/downtime.md)、[`eventTime`](../motion-event/eventtime.md)：第一根手指按下的时刻、这个事件的时刻，毫秒，和 `performance.now()` 是同一个钟。第一根手指的 `touchstart` 里两个相等。
- `target` 是这个视图。

可以取消：`cancelable` 是 `true`，调用 `preventDefault()` 会抑制视图自身的默认触摸处理（不再进入按下态，也不会在抬手时触发 `click` 或 `longclick`）。

## 什么时候派发

- 第一根手指按到视图上时。
- 已经有手指按着、又有一根手指按下时，也派发一次，`actionIndex` 指向新按下的那根。
- 在系统处理按下触摸时当场同步派发。

**听着就拿下整段手势**：视图上有 `touchstart`、[`touchmove`](touchmove-event.md)、[`touchend`](touchend-event.md)、[`touchcancel`](touchcancel-event.md) 任何一种监听器（或者挂着有监听器的 [`GestureDetector`](../gesture-detector.md)、[`ScaleGestureDetector`](../scale-gesture-detector.md)），手指按下时这个视图就拿下这一次手势：

- 之后的 `touchmove`、`touchend` 都给它。手指移出视图之后也给它。
- 它的父视图收不到这一次手势的触摸事件。触摸事件不往上传。
- 它自己的 [`click`](click-event.md)、[`longclick`](longclick-event.md) 和按下态照常。
- 视图不必能点：只听触摸事件的视图也拿下整段手势。
- 摘掉所有触摸事件的监听器之后，下一次按在这个视图上的手势交给父视图。
- 能滚动的父视图还能在手势中途拿走它，这时视图收到 `touchcancel`。不让拿走用 [`disallowsParentIntercept`](disallowsparentintercept.md)。

[`isEnabled`](isenabled.md) 是 `false` 的视图收不到触摸事件。

视图要在页面上才收得到。视图自由时就能加监听器，放进页面之后开始收到；拿下来再放回去，监听器还在。

## 示例

```js
const pad = new TextView();
pad.text = '按我';
pad.addEventListener('touchstart', (e) => {
  const p = e.pointers[0];
  console.log(p.x.toFixed(1), p.y.toFixed(1), e.actionIndex);
});
```

**效果**：`pad` 放进页面后，按在它正中，控制台输出按下的位置和 `0`。在 Pixel 6（Android 17）上，按在一个 411.4 × 44.6 dp 的视图正中，读到 `205.7 22.1 0`。

## 对应的 Android API

`View.setOnTouchListener(View.OnTouchListener)` 里收到的 `ACTION_DOWN` 和 `ACTION_POINTER_DOWN`。Java 的监听器要当场返回「处理了」才拿下手势；这里有监听器就拿下。坐标是 dp，不是像素。

## 参见

- [`touchmove`](touchmove-event.md)、[`touchend`](touchend-event.md)、[`touchcancel`](touchcancel-event.md)
- [`MotionEvent`](../motion-event.md)
- [响应触摸和手势](../../guides/touch.md#读手指的位置)
