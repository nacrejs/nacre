---
type: reference
native: "android.view.View#setOnTouchListener"
---

# `View`：`touchend` 事件

**`touchend`** 事件在手指从屏幕上抬起时派发。

## 语法

```
view.addEventListener('touchend', (event) => { })
```

## 事件对象

一个 [`MotionEvent`](../motion-event.md)：

- [`pointers`](../motion-event/pointers.md)：抬起的那一刻屏幕上的手指，包括正在抬起的这根，位置相对这个视图，单位 [dp](../units.md)。
- [`actionIndex`](../motion-event/actionindex.md)：抬起的是 `pointers` 里的哪一根。一根手指时是 `0`。
- [`downTime`](../motion-event/downtime.md)：和这次手势的 `touchstart` 一样。
- [`eventTime`](../motion-event/eventtime.md)：抬起的时刻，毫秒，和 `performance.now()` 是同一个钟。
- `target` 是这个视图。

可以取消：`cancelable` 是 `true`，调用 `preventDefault()` 会阻止这次抬手触发 `click`。

## 什么时候派发

- 手指抬起时，派发给拿下了这次手势的视图。手指在视图外抬起也派发。拿下手势的规则见 [`touchstart`](touchstart-event.md#什么时候派发)。
- 有几根手指按着时，每抬起一根派发一次，`actionIndex` 指向抬起的那根。
- 手势被能滚动的父视图中途拿走时，派发的是 [`touchcancel`](touchcancel-event.md)，之后没有 `touchend`。
- 在系统处理抬起触摸时当场同步派发。

一次手势以 `touchend` 或 `touchcancel` 结束，二者只有一个。

视图要在页面上才收得到。视图自由时就能加监听器。

## 示例

```js
const card = new TextView();
card.text = '按住看看';
card.addEventListener('touchend', (e) => {
  const held = e.eventTime - e.downTime;
  console.log('按了 ' + Math.round(held) + ' 毫秒');
});
```

**效果**：`card` 放进页面后，按住它再松手，控制台输出按了多久。

## 对应的 Android API

`View.setOnTouchListener(View.OnTouchListener)` 里收到的 `ACTION_UP` 和 `ACTION_POINTER_UP`。坐标是 dp。

## 参见

- [`touchstart`](touchstart-event.md)、[`touchcancel`](touchcancel-event.md)
- [`VelocityTracker`](../velocity-tracker.md)：松手时有多快
- [响应触摸和手势](../../guides/touch.md)
