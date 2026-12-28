---
type: reference
native: "android.view.MotionEvent#obtain"
---

# `MotionEvent()` 构造函数

**`MotionEvent()`** 构造函数创建一个 [`MotionEvent`](../motion-event.md)。

系统派发触摸事件时运行时自己创建它。App 的代码可以用它建一个事件对象，用 [`dispatchEvent()`](../event-target/dispatchevent.md) 派发出去，试一试监听器。

## 语法

```
new MotionEvent(type)
new MotionEvent(type, { pointers, actionIndex, downTime, eventTime, history, cancelable })
```

### 参数

**`type`**

事件名，字符串。什么名字都行，系统派发的是 `'touchstart'`、`'touchmove'`、`'touchend'`、`'touchcancel'`。

**`options.pointers`**

可选，对应 [`pointers`](pointers.md)：屏幕上的手指，一个数组，每一项是一根手指。不传或不是数组时是 `[]`。每根手指坐标的单位是 `px`，缺少或非有限数的字段会补默认值，并转成冻结的对象：

| 字段 | 不写或无效时 |
| --- | --- |
| `id` | `0` |
| `x`、`y` | `0` |
| `screenX`、`screenY` | 与该项的 `x`、`y` 相同 |
| `pressure` | `1` |
| `size`、`touchMajor`、`touchMinor`、`toolMajor`、`toolMinor`、`orientation` | `0` |
| `toolType` | `'unknown'` |

**`options.actionIndex`**

可选，对应 [`actionIndex`](actionindex.md)：刚按下或刚抬起的手指在 `pointers` 里的下标，整数，或者 `null`。按 `Number()` 转换后去掉小数部分：`'1'` 得到 `1`。不传或传 `null` 是 `null`。

**`options.downTime`**、**`options.eventTime`**

可选，对应 [`downTime`](downtime.md) 和 [`eventTime`](eventtime.md)：第一根手指按下的时刻、这次事件的时刻，毫秒。按 `Number()` 转换。不传是 `0`。

**`options.history`**

可选，对应 [`history`](history.md)：在这次事件之前攒下的采样，一个数组，每一项是 `{ eventTime, pointers }`，最早的在前。不传或不是数组时是 `[]`。每个采样在构造时补全默认值并冻结。

**`options.cancelable`**

布尔值，可选，默认 `false`。

### 返回值

一个新的 `MotionEvent`。`pointers` 和 `history` 是冻结的数组。

### 异常

**`TypeError`**

- 没传事件名：`Failed to construct 'MotionEvent': 1 argument required, but only 0 present.`
- `downTime` 或 `eventTime` 转不成有限的数，比如 `MotionEvent: init.downTime must be a finite number, got "abc"`。
- 不带 `new`，当成函数调用。

## 示例

```js
application.addEventListener('activitycreate', (e) => {
  const label = new TextView(e.activity);
  label.addEventListener('touchstart', (ev) => {
    console.log(ev.pointers[0].x, ev.pointers[0].toolType);
  });
  label.dispatchEvent(new MotionEvent('touchstart', {
    pointers: [{ id: 1, x: 50, y: 80, toolType: 'finger' }],
    actionIndex: 0,
    cancelable: true,
  }));
});
```

**结果**：控制台输出 `50 finger`。`dispatchEvent()` 只调用 JS 里的监听器，系统不会以为有手指按下。

## 对应的 Android API

`MotionEvent.obtain(downTime, eventTime, action, pointerCount, pointerProperties, pointerCoords, …)`。JS 里用事件名代替 `action`，手指的编号、工具和坐标写在同一个对象里，坐标单位是 `px`；历史采样写在 `history` 里，不用 `addBatch()`。

## 参见

- [`MotionEvent`](../motion-event.md)
- [`dispatchEvent()`](../event-target/dispatchevent.md)
