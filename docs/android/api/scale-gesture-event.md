---
type: reference
native: android.view.ScaleGestureDetector
---

# `ScaleGestureEvent`

**`ScaleGestureEvent`** 表示缩放手势的一步：两根手指的中心在哪、相距多远，和上一步比放大或缩小了多少。

[`ScaleGestureDetector`](scale-gesture-detector.md) 的三个事件都是它。数值是派发这一步时识别器上的值，长度的单位是 [dp](units.md)。

**继承关系**：[`Event`](event.md) → `ScaleGestureEvent`

## 构造函数

[`ScaleGestureEvent()`](scale-gesture-event/constructor.md)

创建一个 `ScaleGestureEvent`。识别器派发事件时运行时自己创建它；App 的代码可以用它建一个事件对象，用 [`dispatchEvent()`](event-target/dispatchevent.md) 派发出去，试一试监听器。

## 实例属性

还继承 [`Event`](event.md) 的属性，最常用的是 `type` 和 `target`。下表的属性都是只读的，给它们赋值抛 `TypeError`。

| 属性 | 说明 |
| --- | --- |
| [`scaleFactor`](scale-gesture-event/scalefactor.md) <small>只读</small> | 和上一步比的缩放倍数，大于 1 是放大 |
| [`focusX`](scale-gesture-event/focusx.md) <small>只读</small> | 手势中心的横坐标，相对视图，dp |
| [`focusY`](scale-gesture-event/focusy.md) <small>只读</small> | 手势中心的纵坐标，相对视图，dp |
| [`currentSpan`](scale-gesture-event/currentspan.md) <small>只读</small> | 现在两根手指相距多远，dp |
| [`currentSpanX`](scale-gesture-event/currentspanx.md) <small>只读</small> | 现在两根手指在水平方向上相距多远，dp |
| [`currentSpanY`](scale-gesture-event/currentspany.md) <small>只读</small> | 现在两根手指在竖直方向上相距多远，dp |
| [`previousSpan`](scale-gesture-event/previousspan.md) <small>只读</small> | 上一步两根手指相距多远，dp |
| [`previousSpanX`](scale-gesture-event/previousspanx.md) <small>只读</small> | 上一步在水平方向上相距多远，dp |
| [`previousSpanY`](scale-gesture-event/previousspany.md) <small>只读</small> | 上一步在竖直方向上相距多远，dp |
| [`timeDelta`](scale-gesture-event/timedelta.md) <small>只读</small> | 离上一步过了多少毫秒 |
| [`eventTime`](scale-gesture-event/eventtime.md) <small>只读</small> | 这一步的时刻，毫秒 |

这些属性在原型上，不在事件对象自己身上：`Object.keys(event)` 和 `{ ...event }` 拿不到它们，要一个一个读。见[带字段的事件](event.md#带字段的事件)。

## 哪些事件是这个类

| 对象 | 事件 |
| --- | --- |
| [`ScaleGestureDetector`](scale-gesture-detector.md) | [`scalebegin`](scale-gesture-detector/scalebegin-event.md)、[`scale`](scale-gesture-detector/scale-event.md)、[`scaleend`](scale-gesture-detector/scaleend-event.md) |

可以取消：`cancelable` 是 `true`，调用 `preventDefault()` 会取消宿主视图这次手势的默认按压态与点击。

## 示例

```js
const area = new FrameLayout();
const scaler = new ScaleGestureDetector();
scaler.addEventListener('scale', (e) => {
  console.log(e.scaleFactor.toFixed(3), e.focusX.toFixed(1), e.focusY.toFixed(1));
});
scaler.view = area;
```

**效果**：`area` 放进页面后，缩放时每一步输出这一步的倍数和手势中心的位置。在 Pixel 6（Android 17）上用单指快速缩放（点一下，第二下按住往下拖）实测，倍数都大于 1，中心在手指按下的位置。

## 对应的 Android API

`ScaleGestureDetector` 的 `getScaleFactor()`、`getFocusX()`、`getCurrentSpan()` 这些读数，在回调里从识别器上读。这里是派发这一步时的值，放在事件对象上，长度从像素换成了 dp。

## 参见

- [`ScaleGestureDetector`](scale-gesture-detector.md)：派发这些事件的识别器
