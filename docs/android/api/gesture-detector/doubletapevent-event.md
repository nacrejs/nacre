---
type: reference
native: "android.view.GestureDetector.OnDoubleTapListener#onDoubleTapEvent"
---

# `GestureDetector`：`doubletapevent` 事件

**`doubletapevent`** 事件在点两下的第二下里，每收到一个触摸事件（按下、移动、抬起）派发一次。

## 语法

```
detector.addEventListener('doubletapevent', (event) => { })
```

## 事件对象

[`GestureDetectorEvent`](../gesture-detector-event.md)，除 `type`、`target` 外带一个字段：

**[`motionEvent`](../gesture-detector-event/motionevent.md)**

这一次的触摸事件。它的 `type` 说明是哪一种：`'touchstart'`、`'touchmove'` 或 `'touchend'`。

可以取消：`cancelable` 是 `true`，调用 `preventDefault()` 会取消宿主视图这次手势的默认按压态与点击。

## 什么时候派发

- 认出 [`doubletap`](doubletap-event.md) 之后，第二下按下派发一次，第二下按着移动时每次移动派发一次，第二下抬起派发一次。
- 在 Pixel 6（Android 17）上点两下，依次是 `down`、`singletapup`、`doubletap`、`doubletapevent`、`down`、`doubletapevent`：第二下的按下和抬起各一次。
- 当场派发。识别器的 [`view`](view.md) 放进页面之后才派发。

## 示例

第二下按住不放、上下拖动来调大小时，用它跟着第二下的手指：

```js
const map = new View();
/** @type {number | null} */
let startY = null;
const detector = new GestureDetector();
detector.addEventListener('doubletapevent', (e) => {
  const touch = e.motionEvent;
  if (touch === null) return;
  const y = touch.pointers[0].y;
  if (touch.type === 'touchstart') {
    startY = y;
  } else if (touch.type === 'touchmove' && startY !== null) {
    console.log('第二下往下拖了', (y - startY).toFixed(1), 'dp');
  } else if (touch.type === 'touchend') {
    startY = null;
  }
});
detector.view = map;
```

**效果**：`map` 放进页面后，点一下，第二下按住往下拖，控制台输出往下拖了多少 dp。

这种一根手指的缩放，[`ScaleGestureDetector`](../scale-gesture-detector.md) 已经认得出来（快速缩放），直接用它更简单。

## 对应的 Android API

`GestureDetector.OnDoubleTapListener.onDoubleTapEvent(MotionEvent)`。

## 参见

- [`doubletap`](doubletap-event.md)
- [`ScaleGestureDetector`：`isQuickScaleEnabled`](../scale-gesture-detector/isquickscaleenabled.md)
