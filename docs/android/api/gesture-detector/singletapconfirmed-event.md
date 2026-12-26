---
type: reference
native: "android.view.GestureDetector.OnDoubleTapListener#onSingleTapConfirmed"
---

# `GestureDetector`：`singletapconfirmed` 事件

**`singletapconfirmed`** 事件在确定一次点击不是双击时派发：点了一下，过了 [`ViewConfiguration.doubleTapTimeout`](../view-configuration/doubletaptimeout.md) 还没有第二下。

## 语法

```
detector.addEventListener('singletapconfirmed', (event) => { })
```

## 事件对象

[`GestureDetectorEvent`](../gesture-detector-event.md)，除 `type`、`target` 外带一个字段：

**[`motionEvent`](../gesture-detector-event/motionevent.md)**

当时的触摸事件。

可以取消：`cancelable` 是 `true`，调用 `preventDefault()` 会取消宿主视图这次手势的默认按压态与点击。

## 什么时候派发

- 点一下，从抬起开始等 `ViewConfiguration.doubleTapTimeout`，没有第二下就派发。在 Pixel 6（Android 17）上，点一下依次是 `down`、`singletapup`，300 毫秒后 `singletapconfirmed`。
- 点两下时不派发，派发的是 [`doubletap`](doubletap-event.md)。
- 到时当场派发。识别器的 [`view`](view.md) 放进页面之后才派发。

## 示例

```js
const photo = new TextView();
photo.text = '点一下显示说明，点两下放大';
const detector = new GestureDetector();
detector.addEventListener('singletapconfirmed', () => {
  console.log('显示说明');
});
detector.addEventListener('doubletap', () => {
  console.log('放大');
});
detector.view = photo;
```

**效果**：`photo` 放进页面后，点一下，约 300 毫秒后输出 `显示说明`；点两下只输出 `放大`。

同一个视图上不需要区分双击时，用 [`singletapup`](singletapup-event.md) 或视图的 [`click`](../view/click-event.md)，它们不用等这 300 毫秒。

## 对应的 Android API

`GestureDetector.OnDoubleTapListener.onSingleTapConfirmed(MotionEvent)`。Java 要另外用 `setOnDoubleTapListener()` 装上；这里直接监听事件。

## 参见

- [`doubletap`](doubletap-event.md)
- [`ViewConfiguration.doubleTapTimeout`](../view-configuration/doubletaptimeout.md)
- [响应触摸和手势](../../guides/touch.md#区分单击和双击)
