---
type: reference
native: android.view.GestureDetector.OnGestureListener
---

# `GestureDetectorEvent`

**`GestureDetectorEvent`** 表示 [`GestureDetector`](gesture-detector.md) 认出的一个手势，带着认出它的那一刻的触摸事件。

**继承关系**：[`Event`](event.md) → `GestureDetectorEvent`

它有两个子类，多带几个字段：拖动的 [`GestureDetectorPanEvent`](gesture-detector-pan-event.md) 和快速滑动的 [`GestureDetectorFlingEvent`](gesture-detector-fling-event.md)。

## 构造函数

[`GestureDetectorEvent()`](gesture-detector-event/constructor.md)

创建一个 `GestureDetectorEvent`。识别器派发事件时运行时自己创建它；App 的代码可以用它建一个事件对象，用 [`dispatchEvent()`](event-target/dispatchevent.md) 派发出去，试一试监听器。

## 实例属性

还继承 [`Event`](event.md) 的属性，最常用的是 `type` 和 `target`。下表的属性是只读的，给它赋值抛 `TypeError`。

| 属性 | 说明 |
| --- | --- |
| [`motionEvent`](gesture-detector-event/motionevent.md) <small>只读</small> | 认出手势那一刻的触摸事件 |

这个属性在原型上，不在事件对象自己身上：`Object.keys(event)` 和 `{ ...event }` 拿不到它。见[带字段的事件](event.md#带字段的事件)。

## 哪些事件是这个类

| 对象 | 事件 |
| --- | --- |
| [`GestureDetector`](gesture-detector.md) | [`down`](gesture-detector/down-event.md)、[`showpress`](gesture-detector/showpress-event.md)、[`singletapup`](gesture-detector/singletapup-event.md)、[`longpress`](gesture-detector/longpress-event.md)、[`singletapconfirmed`](gesture-detector/singletapconfirmed-event.md)、[`doubletap`](gesture-detector/doubletap-event.md)、[`doubletapevent`](gesture-detector/doubletapevent-event.md) |

[`pan`](gesture-detector/pan-event.md) 是子类 `GestureDetectorPanEvent`，[`fling`](gesture-detector/fling-event.md) 是子类 `GestureDetectorFlingEvent`，它们也是 `GestureDetectorEvent` 的实例。

可以取消：`cancelable` 是 `true`，调用 `preventDefault()` 会取消宿主视图这次手势的默认按压态与点击。

## 示例

```js
const label = new TextView();
label.text = '按我';
const detector = new GestureDetector();
detector.addEventListener('down', (e) => {
  const touch = e.motionEvent;
  if (touch === null) return;
  console.log(touch.type, touch.pointers[0].x.toFixed(1));
});
detector.view = label;
```

**效果**：`label` 放进页面后，手指按下时控制台输出 `touchstart` 和按下的位置（相对 `label` 左上角，dp）。

## 对应的 Android API

`GestureDetector.OnGestureListener` 和 `OnDoubleTapListener` 的回调收到的 `MotionEvent` 参数，在这里是事件对象上的 `motionEvent`。

## 参见

- [`GestureDetector`](gesture-detector.md)：派发这些事件的识别器
- [`MotionEvent`](motion-event.md)：`motionEvent` 的类型
