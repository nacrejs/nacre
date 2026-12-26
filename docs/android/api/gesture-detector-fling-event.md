---
type: reference
native: android.view.GestureDetector.OnGestureListener
---

# `GestureDetectorFlingEvent`

**`GestureDetectorFlingEvent`** 表示一次快速滑动：手指移动得很快时抬起，带着抬起那一刻的速度和按下那一刻的触摸事件。

**继承关系**：[`Event`](event.md) → [`GestureDetectorEvent`](gesture-detector-event.md) → `GestureDetectorFlingEvent`

## 构造函数

[`GestureDetectorFlingEvent()`](gesture-detector-fling-event/constructor.md)

创建一个 `GestureDetectorFlingEvent`。识别器派发 `fling` 时运行时自己创建它；App 的代码可以用它建一个事件对象，用 [`dispatchEvent()`](event-target/dispatchevent.md) 派发出去，试一试监听器。

## 实例属性

还继承 [`GestureDetectorEvent`](gesture-detector-event.md) 的 [`motionEvent`](gesture-detector-event/motionevent.md)（抬起的触摸事件）和 [`Event`](event.md) 的属性。下表的属性都是只读的，给它们赋值抛 `TypeError`。

| 属性 | 说明 |
| --- | --- |
| [`downEvent`](gesture-detector-fling-event/downevent.md) <small>只读</small> | 手指按下那一刻的触摸事件 |
| [`velocityX`](gesture-detector-fling-event/velocityx.md) <small>只读</small> | 抬起时水平方向的速度，dp/秒，往右是正 |
| [`velocityY`](gesture-detector-fling-event/velocityy.md) <small>只读</small> | 抬起时竖直方向的速度，dp/秒，往下是正 |

这些属性在原型上，不在事件对象自己身上：`Object.keys(event)` 和 `{ ...event }` 拿不到它们，要一个一个读。见[带字段的事件](event.md#带字段的事件)。

## 哪些事件是这个类

| 对象 | 事件 |
| --- | --- |
| [`GestureDetector`](gesture-detector.md) | [`fling`](gesture-detector/fling-event.md) |

可以取消：`cancelable` 是 `true`，调用 `preventDefault()` 会取消宿主视图这次手势的默认按压态与点击。

## 示例

```js
const strip = new TextView();
strip.text = '往左或往右甩';
const detector = new GestureDetector();
detector.addEventListener('fling', (e) => {
  if (Math.abs(e.velocityX) > Math.abs(e.velocityY)) {
    console.log(e.velocityX > 0 ? '往右甩' : '往左甩', Math.round(e.velocityX));
  }
});
detector.view = strip;
```

**效果**：`strip` 放进页面后，手指在它上面很快地往右滑出去，控制台输出 `往右甩` 和速度（dp/秒）。在 Pixel 6（Android 17）上，305 毫秒滑过 300 像素读到约 381 dp/秒。

## 对应的 Android API

`GestureDetector.OnGestureListener.onFling(e1, e2, velocityX, velocityY)`。`e1` 是 `downEvent`，`e2` 是 `motionEvent`；速度从像素每秒换成了 dp/秒。

## 参见

- [`fling`](gesture-detector/fling-event.md) 事件
- [`VelocityTracker`](velocity-tracker.md)：任何时候都能算速度
- [单位](units.md#速度dp-每秒)
