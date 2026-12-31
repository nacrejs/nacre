---
type: reference
native: android.view.ScaleGestureDetector
---

# `ScaleGestureDetector`

**`ScaleGestureDetector`** 识别双指捏合缩放手势，通过将 [`MotionEvent`](motion-event.md) 传给 `onTouchEvent(event)` 并监听 `scalebegin`、`scale`、`scaleend` 事件消费缩放状态。

**继承关系**：[`EventTarget`](event-target.md) → `ScaleGestureDetector`

## 构造函数

```js
new ScaleGestureDetector(activity)
```

- `activity`：[`Activity`](activity.md)。必传。

## 实例属性

| 属性 | 说明 |
| --- | --- |
| `isInProgress` <small>只读</small> | 当前是否处于缩放手势过程中 |
| `isQuickScaleEnabled` | 是否启用双击滑动快速缩放 |
| `isStylusScaleEnabled` | 是否启用触控笔按键缩放 |
| `scaleFactor` <small>只读</small> | 本次缩放相对于上一次事件的缩放因子 |
| `focusX` <small>只读</small> | 缩放焦点 X 坐标（`px`） |
| `focusY` <small>只读</small> | 缩放焦点 Y 坐标（`px`） |
| `currentSpan` <small>只读</small> | 当前两指间距（`px`） |
| `previousSpan` <small>只读</small> | 上一次两指间距（`px`） |
| `currentSpanX` <small>只读</small> | 当前水平间距（`px`） |
| `currentSpanY` <small>只读</small> | 当前竖直间距（`px`） |
| `previousSpanX` <small>只读</small> | 上一次水平间距（`px`） |
| `previousSpanY` <small>只读</small> | 上一次竖直间距（`px`） |
| `eventTime` <small>只读</small> | 当前手势事件时间戳（ms） |
| `timeDelta` <small>只读</small> | 与上一次事件的时间间隔（ms） |

## 实例方法

还继承 [`EventTarget`](event-target.md) 方法。

| 方法 | 说明 |
| --- | --- |
| `onTouchEvent(event)` | 向检测器输入一条 [`MotionEvent`](motion-event.md) 并触发缩放事件回调 |

## 事件

| 事件 | 事件类 | 说明 |
| --- | --- | --- |
| `scalebegin` | [`ScaleGestureEvent`](scale-gesture-event.md) | 缩放开始时**同步**派发；调用 `preventDefault()` 可拒绝对本次缩放的识别 |
| `scale` | [`ScaleGestureEvent`](scale-gesture-event.md) | 缩放进行中**同步**派发；调用 `preventDefault()` 表示未消费本次事件，不重置上一次基准状态 |
| `scaleend` | [`ScaleGestureEvent`](scale-gesture-event.md) | 缩放结束时**同步**派发 |

## 对应的 Android API

`android.view.ScaleGestureDetector`。

## 参见

- [`ScaleGestureEvent`](scale-gesture-event.md)
- [`MotionEvent`](motion-event.md)
