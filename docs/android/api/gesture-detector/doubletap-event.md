---
type: reference
native: "android.view.GestureDetector.OnDoubleTapListener#onDoubleTap"
---

# `GestureDetector`：`doubletap` 事件

**`doubletap`** 事件在点两下的第二下按下时派发。

## 语法

```
detector.addEventListener('doubletap', (event) => { })
```

## 事件对象

[`GestureDetectorEvent`](../gesture-detector-event.md)，除 `type`、`target` 外带一个字段：

**[`motionEvent`](../gesture-detector-event/motionevent.md)**

当时的触摸事件。

可以取消：`cancelable` 是 `true`，调用 `preventDefault()` 会取消宿主视图这次手势的默认按压态与点击。

## 什么时候派发

- 第一下抬起之后，在 [`ViewConfiguration.doubleTapTimeout`](../view-configuration/doubletaptimeout.md)（Pixel 6 上是 300 毫秒）以内、离第一下 [`doubleTapSlop`](../view-configuration/doubletapslop.md)（Pixel 6 上约 100 dp）以内按下第二下，派发一次。第二下按下时就派发，不等抬起。
- 在 Pixel 6（Android 17）上点两下，依次是 `down`、`singletapup`、`doubletap`、`doubletapevent`、`down`、`doubletapevent`。
- 派发了 `doubletap`，就不再派发 [`singletapconfirmed`](singletapconfirmed-event.md)。
- 当场派发。识别器的 [`view`](view.md) 放进页面之后才派发。

两下离得太远也算单独的两下。

## 示例

```js
const photo = new View();
let zoomed = false;
const detector = new GestureDetector();
detector.addEventListener('doubletap', () => {
  zoomed = !zoomed;
  photo.animate({ scaleX: zoomed ? 2 : 1, scaleY: zoomed ? 2 : 1 }, { duration: 200 });
});
detector.view = photo;
```

**效果**：`photo` 放进页面后，点两下放大到 2 倍，再点两下缩回原来的大小。

## 对应的 Android API

`GestureDetector.OnDoubleTapListener.onDoubleTap(MotionEvent)`。Java 要另外用 `setOnDoubleTapListener()` 装上；这里直接监听事件。

## 参见

- [`doubletapevent`](doubletapevent-event.md)：第二下里的每个触摸事件
- [`singletapconfirmed`](singletapconfirmed-event.md)
