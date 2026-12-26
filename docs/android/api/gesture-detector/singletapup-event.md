---
type: reference
native: "android.view.GestureDetector.OnGestureListener#onSingleTapUp"
---

# `GestureDetector`：`singletapup` 事件

**`singletapup`** 事件在点一下之后手指抬起时派发：按下后没有移动出拖动的范围，就抬起了。

## 语法

```
detector.addEventListener('singletapup', (event) => { })
```

## 事件对象

[`GestureDetectorEvent`](../gesture-detector-event.md)，除 `type`、`target` 外带一个字段：

**[`motionEvent`](../gesture-detector-event/motionevent.md)**

当时的触摸事件。

可以取消：`cancelable` 是 `true`，调用 `preventDefault()` 会取消宿主视图这次手势的默认按压态与点击。

## 什么时候派发

- 点一下，手指抬起时派发，紧跟在 [`down`](down-event.md) 后面。
- 不等第二下：点两下时，第一下抬起就派发一次；第二下抬起不再派发。要等确定不是双击，用 [`singletapconfirmed`](singletapconfirmed-event.md)。
- 手指移动超过 [`touchSlop`](../view-configuration/touchslop.md) 之后算拖动，抬起时不派发。
- 当场派发。识别器的 [`view`](view.md) 放进页面之后才派发。

在 Pixel 6（Android 17）上，点一下依次是 `down`、`singletapup`、`singletapconfirmed`；点两下是 `down`、`singletapup`、`doubletap`、`doubletapevent`、`down`、`doubletapevent`。

## 示例

```js
const button = new TextView();
button.text = '点我';
const detector = new GestureDetector();
detector.addEventListener('singletapup', () => {
  console.log('点了');
});
detector.view = button;
```

**效果**：`button` 放进页面后，点一下，控制台马上输出 `点了`，不等双击的时限。

只要响应点一下的话，视图的 [`click`](../view/click-event.md) 事件更简单，不需要识别器。

## 对应的 Android API

`GestureDetector.OnGestureListener.onSingleTapUp(MotionEvent)`。

## 参见

- [`singletapconfirmed`](singletapconfirmed-event.md)：确定不是双击之后
- [`click`](../view/click-event.md)
