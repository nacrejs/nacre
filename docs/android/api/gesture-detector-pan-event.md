---
type: reference
native: android.view.GestureDetector.OnGestureListener
---

# `GestureDetectorPanEvent`

**`GestureDetectorPanEvent`** 表示拖动中的一步：手指从上一次 [`pan`](gesture-detector/pan-event.md) 到这一次移动了多远，以及按下那一刻的触摸事件。

**继承关系**：[`Event`](event.md) → [`GestureDetectorEvent`](gesture-detector-event.md) → `GestureDetectorPanEvent`

## 构造函数

[`GestureDetectorPanEvent()`](gesture-detector-pan-event/constructor.md)

创建一个 `GestureDetectorPanEvent`。识别器派发 `pan` 时运行时自己创建它；App 的代码可以用它建一个事件对象，用 [`dispatchEvent()`](event-target/dispatchevent.md) 派发出去，试一试监听器。

## 实例属性

还继承 [`GestureDetectorEvent`](gesture-detector-event.md) 的 [`motionEvent`](gesture-detector-event/motionevent.md)（这一次移动的触摸事件）和 [`Event`](event.md) 的属性。下表的属性都是只读的，给它们赋值抛 `TypeError`。

| 属性 | 说明 |
| --- | --- |
| [`downEvent`](gesture-detector-pan-event/downevent.md) <small>只读</small> | 手指按下那一刻的触摸事件 |
| [`deltaX`](gesture-detector-pan-event/deltax.md) <small>只读</small> | 从上一次 `pan` 到这一次，手指往右移动了多少，dp |
| [`deltaY`](gesture-detector-pan-event/deltay.md) <small>只读</small> | 从上一次 `pan` 到这一次，手指往下移动了多少，dp |

这些属性在原型上，不在事件对象自己身上：`Object.keys(event)` 和 `{ ...event }` 拿不到它们，要一个一个读。见[带字段的事件](event.md#带字段的事件)。

## 哪些事件是这个类

| 对象 | 事件 |
| --- | --- |
| [`GestureDetector`](gesture-detector.md) | [`pan`](gesture-detector/pan-event.md) |

可以取消：`cancelable` 是 `true`，调用 `preventDefault()` 会取消宿主视图这次手势的默认按压态与点击。

## 示例

```js
const area = new FrameLayout();
const card = new TextView();
card.text = '拖我';
area.addView(card);

const detector = new GestureDetector();
detector.addEventListener('pan', (e) => {
  card.translationX += e.deltaX;
  card.translationY += e.deltaY;
});
detector.view = area;
```

**效果**：`area` 放进页面后，手指在 `area` 上拖动，`card` 跟着手指移动同样的距离。

## 对应的 Android API

`GestureDetector.OnGestureListener.onScroll(e1, e2, distanceX, distanceY)`。`e1` 是 `downEvent`，`e2` 是 `motionEvent`。Java 的 `distanceX` 是上一次减这一次、单位是像素；`deltaX` 是这一次减上一次、单位是 dp，方向和手指一致，正负号和 `distanceX` 相反。

## 参见

- [`pan`](gesture-detector/pan-event.md) 事件
- [`GestureDetectorFlingEvent`](gesture-detector-fling-event.md)：松手时的速度
