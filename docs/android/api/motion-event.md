---
type: reference
native: android.view.MotionEvent
status: partial
---

# `MotionEvent`

**`MotionEvent`** 表示一次触摸：这一刻屏幕上有哪几根手指、各在哪里、按得多重，刚按下或刚抬起的是哪一根，以及发生的时刻。

视图的 [`touchstart`](view/touchstart-event.md)、[`touchmove`](view/touchmove-event.md)、[`touchend`](view/touchend-event.md)、[`touchcancel`](view/touchcancel-event.md) 四个事件的事件对象都是它。[`GestureDetector`](gesture-detector.md) 认出手势时，事件上的 [`motionEvent`](gesture-detector-event/motionevent.md) 也是它；[`ViewGroup`](view-group.md) 派发 [`touchintercept`](view-group/touchintercept-event.md) 时，事件上的 [`motionEvent`](touch-intercept-event/motionevent.md) 也是它。

位置和长度的单位是 [dp](units.md)，时刻是毫秒，和 `performance.now()` 用同一个时钟，可以直接相减。

**继承关系**：[`Event`](event.md) → `MotionEvent`

怎么用触摸事件跟着手指移动、算速度，见指南[响应触摸和手势](../guides/touch.md)。

## 构造函数

[`MotionEvent()`](motion-event/constructor.md)

创建一个 `MotionEvent`。系统派发触摸事件时运行时自己创建它；App 的代码用它造一段触摸数据交给 [`VelocityTracker`](velocity-tracker.md)，或者用 [`dispatchEvent()`](event-target/dispatchevent.md) 派发出去试一试监听器。

## 实例属性

还继承 [`Event`](event.md) 的属性，最常用的是 `type` 和 `target`。下表的属性都是只读的，给它们赋值抛 `TypeError`。

| 属性 | 说明 |
| --- | --- |
| [`pointers`](motion-event/pointers.md) <small>只读</small> | 屏幕上的每一根手指：位置、压力、接触面积、编号 |
| [`actionIndex`](motion-event/actionindex.md) <small>只读</small> | 刚按下或刚抬起的手指在 `pointers` 里的下标 |
| [`downTime`](motion-event/downtime.md) <small>只读</small> | 第一根手指按下的时刻，毫秒 |
| [`eventTime`](motion-event/eventtime.md) <small>只读</small> | 这次事件的时刻，毫秒 |
| [`history`](motion-event/history.md) <small>只读</small> | 上一次事件之后攒下的采样 |

这些属性在原型上，不在事件对象自己身上：`Object.keys(event)` 和 `{ ...event }` 拿不到它们，要一个一个读。见[带字段的事件](event.md#带字段的事件)。

## 哪些事件是这个类

| 对象 | 事件 |
| --- | --- |
| [`View`](view.md) | [`touchstart`](view/touchstart-event.md)、[`touchmove`](view/touchmove-event.md)、[`touchend`](view/touchend-event.md)、[`touchcancel`](view/touchcancel-event.md) |

可以取消：`cancelable` 是 `true`，在同步事件回调里调 `preventDefault()` 会抑制该视图自身的默认触摸处理（按下态、`click`、`longclick`）。要动态控制父视图是否拦截，用 [`requestDisallowInterceptTouchEvent()`](view/requestdisallowintercepttouchevent.md) 或 [`disallowsParentIntercept`](view/disallowsparentintercept.md)。

## 示例

### 输出手指的位置

从空白 App 开始，手指在页面上按下、移动时输出它的位置。

```js
application.addEventListener('activitycreate', (e) => {
  const pad = new TextView();
  pad.text = '在这里按下、移动';
  pad.textSize = 20;

  pad.addEventListener('touchstart', (ev) => {
    const p = ev.pointers[0];
    console.log('按下', p.x.toFixed(1), p.y.toFixed(1));
  });
  pad.addEventListener('touchmove', (ev) => {
    const p = ev.pointers[0];
    console.log('移动', p.x.toFixed(1), p.y.toFixed(1));
  });
  pad.addEventListener('touchend', (ev) => {
    console.log('抬起，按了', Math.round(ev.eventTime - ev.downTime), '毫秒');
  });

  e.activity.contentView = pad;
});
```

**效果**

- 手指按下时，控制台输出按下的位置：相对 `pad` 左上角，单位是 dp。`pad` 铺满整个页面。
- 手指移动时接着输出新的位置；抬起时输出按了多久。

## 对应的 Android API

Java 在一个 `OnTouchListener` 里收全部触摸，用 `getActionMasked()` 区分是哪一种；JS 里是四个事件。

| Java | JS |
| --- | --- |
| `ACTION_DOWN`、`ACTION_POINTER_DOWN` | `touchstart` 事件 |
| `ACTION_MOVE` | `touchmove` 事件 |
| `ACTION_UP`、`ACTION_POINTER_UP` | `touchend` 事件 |
| `ACTION_CANCEL` | `touchcancel` 事件 |
| `event.getPointerCount()` | `event.pointers.length` |
| `event.getX(i)`、`getY(i)` | `event.pointers[i].x`、`.y`（dp，不是像素） |
| `event.getRawX(i)`、`getRawY(i)` | `event.pointers[i].screenX`、`.screenY`（dp） |
| `event.getPointerId(i)` | `event.pointers[i].id` |
| `event.getActionIndex()` | `event.actionIndex`（`touchmove`、`touchcancel` 上是 `null`） |
| `event.getDownTime()`、`getEventTime()` | `event.downTime`、`event.eventTime`（和 `performance.now()` 同一个时钟） |
| `event.getHistoricalX(i, h)` | `event.history[h].pointers[i].x` |
| `MotionEvent.obtain(…)` | `new MotionEvent(type, init)` |

## 参见

- [响应触摸和手势](../guides/touch.md)：点击、跟着手指移动、手势、速度
- [`VelocityTracker`](velocity-tracker.md)：用触摸事件算速度
- [`GestureDetector`](gesture-detector.md)：认出点按、双击、拖动、快速滑动
- [单位](units.md)：dp 和毫秒
