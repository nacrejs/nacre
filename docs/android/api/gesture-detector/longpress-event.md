---
type: reference
native: "android.view.GestureDetector.OnGestureListener#onLongPress"
---

# `GestureDetector`：`longpress` 事件

**`longpress`** 事件在手指按下后不动、按住够久时派发。

## 语法

```
detector.addEventListener('longpress', (event) => { })
```

## 事件对象

[`GestureDetectorEvent`](../gesture-detector-event.md)，除 `type`、`target` 外带一个字段：

**[`motionEvent`](../gesture-detector-event/motionevent.md)**

当时的触摸事件。

可以取消：`cancelable` 是 `true`，调用 `preventDefault()` 会取消宿主视图这次手势的默认按压态与点击。

## 什么时候派发

- 手指按下后不移动，过了 [`ViewConfiguration.longPressTimeout`](../view-configuration/longpresstimeout.md)（Pixel 6 上是 400 毫秒）派发一次。手指还按着时就派发，不等抬起。
- 在它之前有 [`down`](down-event.md) 和 [`showpress`](showpress-event.md)：在 Pixel 6（Android 17）上按住 1 秒，依次是 `down`、`showpress`、`longpress`。
- [`isLongpressEnabled`](islongpressenabled.md) 是 `false` 时不派发。
- 到时当场派发。识别器的 [`view`](view.md) 放进页面之后才派发。

## 示例

```js
const photo = new TextView();
photo.text = '按住预览';
const detector = new GestureDetector();
detector.addEventListener('longpress', () => {
  photo.performHapticFeedback('longPress');
  console.log('打开预览');
});
detector.view = photo;
```

**效果**：`photo` 放进页面后，按住它 0.4 秒，手机震一下，控制台输出 `打开预览`。

只要响应长按的话，视图的 [`longclick`](../view/longclick-event.md) 事件更简单，不需要识别器。

## 对应的 Android API

`GestureDetector.OnGestureListener.onLongPress(MotionEvent)`。

## 参见

- [`isLongpressEnabled`](islongpressenabled.md)
- [`longclick`](../view/longclick-event.md)：视图上的长按
