---
type: reference
native: "android.view.View#setOnTouchListener"
---

# `View`：`touchmove` 事件

**`touchmove`** 事件在按着的手指移动时派发。

## 语法

```
view.addEventListener('touchmove', (event) => { })
```

## 事件对象

一个 [`MotionEvent`](../motion-event.md)：

- [`pointers`](../motion-event/pointers.md)：每根手指现在的位置，相对这个视图，单位 [dp](../units.md)。手指移出视图后照样相对这个视图，可能是负数或大于视图的宽高。
- [`actionIndex`](../motion-event/actionindex.md)：`null`。
- [`history`](../motion-event/history.md)：上一个事件之后、这个事件之前的采样，从早到晚。手指移动时系统把几个采样攒成一个事件，要画出平滑的轨迹就把它们也用上。
- [`downTime`](../motion-event/downtime.md)、[`eventTime`](../motion-event/eventtime.md)：毫秒，和 `performance.now()` 是同一个钟。
- `target` 是这个视图。

可以取消：`cancelable` 是 `true`，调用 `preventDefault()` 会取消视图这次手势的默认按压与后续 `click`。

## 什么时候派发

- 手指按下之后、抬起之前，手指移动时派发。在 Pixel 6（Android 17）上，305 毫秒的一次滑动收到 27 个 `touchmove`，每个都带 `history`。
- 只给拿下了这次手势的视图：手指是在它上面按下的、它听着触摸事件。规则见 [`touchstart`](touchstart-event.md#什么时候派发)。
- 在系统处理移动触摸时当场同步派发。

视图要在页面上才收得到。视图自由时就能加监听器。

## 示例

```js
const canvas = new TextView();
canvas.text = '在这里画';
/** @type {{ x: number, y: number }[]} */
const points = [];
canvas.addEventListener('touchmove', (e) => {
  for (const sample of e.history) {
    points.push({ x: sample.pointers[0].x, y: sample.pointers[0].y });
  }
  points.push({ x: e.pointers[0].x, y: e.pointers[0].y });
});
canvas.addEventListener('touchend', () => console.log(points.length));
```

**效果**：`canvas` 放进页面后，按着它划一下再松手，控制台输出这一划记下的点数，比 `touchmove` 的次数多：`history` 里的采样也记下了。

## 对应的 Android API

`View.setOnTouchListener(View.OnTouchListener)` 里收到的 `ACTION_MOVE`。Java 的 `getHistoricalX(i)` 这类方法换成了 `history` 数组，坐标是 dp。

## 参见

- [`touchstart`](touchstart-event.md)、[`touchend`](touchend-event.md)
- [`MotionEvent`：`history`](../motion-event/history.md)
- [响应触摸和手势](../../guides/touch.md#跟着手指移动视图)
