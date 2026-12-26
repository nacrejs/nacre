---
type: reference
native: "android.view.GestureDetector.OnGestureListener#onDown"
---

# `GestureDetector`：`down` 事件

**`down`** 事件在手指按到识别器所在的视图上时派发。

## 语法

```
detector.addEventListener('down', (event) => { })
```

## 事件对象

[`GestureDetectorEvent`](../gesture-detector-event.md)，除 `type`、`target` 外带一个字段：

**[`motionEvent`](../gesture-detector-event/motionevent.md)**

按下的那个触摸事件，`type` 是 `'touchstart'`，位置相对识别器所在的视图，单位是 dp。

可以取消：`cancelable` 是 `true`，调用 `preventDefault()` 会取消宿主视图这次手势的默认按压态与点击。

## 什么时候派发

- 每次手指按下时派发，在同一段手势的其他事件之前。
- 点两下时，第二下按下也派发一次，排在 [`doubletap`](doubletap-event.md) 和第一个 [`doubletapevent`](doubletapevent-event.md) 之后。
- 当场派发。识别器的 [`view`](view.md) 放进页面之后才派发。
- 识别器的 [`view`](view.md) 放进页面之后才派发。识别器没挂上时就能加监听器。

## 示例

```js
const card = new TextView();
card.text = '按我';
const detector = new GestureDetector();
detector.addEventListener('down', (e) => {
  const touch = e.motionEvent;
  if (touch === null) return;
  const p = touch.pointers[0];
  console.log('按在', p.x.toFixed(1), p.y.toFixed(1));
});
detector.view = card;
```

**效果**：`card` 放进页面后，手指按下时控制台输出按下的位置。在 Pixel 6（Android 17）上点在视图正中，读到的 `x` 是视图宽度的一半。

## 对应的 Android API

`GestureDetector.OnGestureListener.onDown(MotionEvent)`。Java 的回调要返回布尔值；这里当场派发，调用 `preventDefault()` 可取消宿主默认触摸处理。

## 参见

- [`GestureDetector`](../gesture-detector.md#事件的顺序)：几种手势依次派发哪些事件
- [`touchstart`](../view/touchstart-event.md)：视图上的按下事件
