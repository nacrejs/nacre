---
type: reference
native: "android.view.MotionEvent#getDownTime"
---

# `MotionEvent`：`downTime` 属性

**`downTime`** 只读属性是这一段手势里第一根手指按下的时刻，单位是毫秒。

## 值

数。

- 可读：是。
- 可写：否。给它赋值抛 `TypeError`。
- 同一段手势（从第一根手指按下，到最后一根手指抬起或 `touchcancel`）的每个事件，`downTime` 都相同。
- 第一根手指的 `touchstart` 里，`downTime` 等于 [`eventTime`](eventtime.md)。
- 可以和同一段手势里事件的 `eventTime` 相减，算出按下之后过了多久。
- 精确到毫秒。
- 用 [`new MotionEvent()`](constructor.md) 创建时没给，是 `0`。

## 示例

```js
application.addEventListener('activitycreate', (e) => {
  const button = new TextView(e.activity);
  button.text = '按住我';
  button.addEventListener('touchend', (ev) => {
    console.log('按了', Math.round(ev.eventTime - ev.downTime), '毫秒');
  });
  e.activity.setContentView(button);
});
```

**效果**：`button` 放进页面后，按下再抬起，控制台输出按了多久。

## 对应的 Android API

`MotionEvent.getDownTime()`。

## 参见

- [`eventTime`](eventtime.md)
- [`performance`](../performance.md)
