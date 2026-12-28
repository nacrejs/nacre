---
type: reference
native: "android.view.MotionEvent#getEventTime"
---

# `MotionEvent`：`eventTime` 属性

**`eventTime`** 只读属性是这次事件发生的时刻，单位是毫秒。

## 值

数。

- 可读：是。
- 可写：否。给它赋值抛 `TypeError`。
- 是手指这一刻在屏幕上的时刻，不是回调执行的时刻。
- 同一段手势里，后来的事件的 `eventTime` 不会比前面的小。
- [`history`](history.md) 里每个采样有自己的 `eventTime`，都比这次事件的早。
- 精确到毫秒。
- 用 [`new MotionEvent()`](constructor.md) 创建时没给，是 `0`。

## 示例

```js
application.addEventListener('activitycreate', (e) => {
  const strip = new TextView(e.activity);
  /** @type {number | null} */
  let last = null;
  strip.addEventListener('touchmove', (ev) => {
    if (last !== null) console.log('离上一次', (ev.eventTime - last).toFixed(1), '毫秒');
    last = ev.eventTime;
  });
  strip.addEventListener('touchend', () => {
    last = null;
  });
  e.activity.setContentView(strip);
});
```

**效果**：`strip` 放进页面后，手指在上面移动时，控制台输出相邻两次 `touchmove` 隔了多少毫秒。

## 对应的 Android API

`MotionEvent.getEventTime()`。

## 参见

- [`downTime`](downtime.md)
- [`history`](history.md)
