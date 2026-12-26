---
type: reference
native: "android.view.GestureDetector.OnGestureListener#onShowPress"
---

# `GestureDetector`：`showpress` 事件

**`showpress`** 事件在手指按下之后没有移动、也没有抬起，过了 [`ViewConfiguration.tapTimeout`](../view-configuration/taptimeout.md) 时派发。这时可以把视图显示成按下的样子。

## 语法

```
detector.addEventListener('showpress', (event) => { })
```

## 事件对象

[`GestureDetectorEvent`](../gesture-detector-event.md)，除 `type`、`target` 外带一个字段：

**[`motionEvent`](../gesture-detector-event/motionevent.md)**

当时的触摸事件。

可以取消：`cancelable` 是 `true`，调用 `preventDefault()` 会取消宿主视图这次手势的默认按压态与点击。

## 什么时候派发

- 手指按下后按着不动，过了 `ViewConfiguration.tapTimeout`（Pixel 6 上是 100 毫秒）派发一次。
- 很快地点一下就抬起，不派发：在 Pixel 6（Android 17）上点一下，只有 `down`、`singletapup`、`singletapconfirmed`。
- 按住不动时，`showpress` 在 [`longpress`](longpress-event.md) 之前。[`isLongpressEnabled`](islongpressenabled.md) 是 `false` 时照样派发。
- 到时当场派发。识别器的 [`view`](view.md) 放进页面之后才派发。

这个事件让按下的样子等一小会儿再出现：在能滚动的列表里，手指按下马上就滑，项不会闪一下按下的样子。

## 示例

```js
const row = new TextView();
row.text = '列表里的一项';
const detector = new GestureDetector();
detector.addEventListener('showpress', () => {
  row.alpha = 0.6;
});
row.addEventListener('touchend', () => {
  row.alpha = 1;
});
row.addEventListener('touchcancel', () => {
  row.alpha = 1;
});
detector.view = row;
```

**效果**：`row` 放进页面后，按住它 0.1 秒左右变淡，抬起手指或者手势被能滚动的父视图拿走时恢复。

## 对应的 Android API

`GestureDetector.OnGestureListener.onShowPress(MotionEvent)`。

## 参见

- [`down`](down-event.md)
- [`ViewConfiguration.tapTimeout`](../view-configuration/taptimeout.md)
