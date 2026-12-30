---
type: reference
native: android.view.ScaleGestureDetector
---

# `ScaleGestureEvent`

**`ScaleGestureEvent`** 是 [`ScaleGestureDetector`](scale-gesture-detector.md) 派发 `scalebegin`、`scale`、`scaleend` 时携带的事件对象。

**继承关系**：[`Event`](event.md) → `ScaleGestureEvent`

## 构造函数

```js
new ScaleGestureEvent(type, init?)
```

## 实例属性

还继承 [`Event`](event.md) 的属性。以下属性均为只读：

| 属性 | 说明 |
| --- | --- |
| `scaleFactor` | 相对上次事件的缩放倍率 |
| `focusX` | 缩放焦点 X（`px`） |
| `focusY` | 缩放焦点 Y（`px`） |
| `currentSpan` | 当前两指间距（`px`） |
| `previousSpan` | 上一次两指间距（`px`） |
| `currentSpanX` | 当前水平间距（`px`） |
| `currentSpanY` | 当前竖直间距（`px`） |
| `previousSpanX` | 上一次水平间距（`px`） |
| `previousSpanY` | 上一次竖直间距（`px`） |
| `eventTime` | 事件时间戳（ms） |
| `timeDelta` | 距上次事件的时间间隔（ms） |
| `isInProgress` | 是否正在缩放中 |

## 对应的 Android API

`android.view.ScaleGestureDetector.OnScaleGestureListener`。

## 参见

- [`ScaleGestureDetector`](scale-gesture-detector.md)
