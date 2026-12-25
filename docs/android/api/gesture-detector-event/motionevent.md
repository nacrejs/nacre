---
type: reference
---

# `GestureDetectorEvent`：`motionEvent` 属性

**`motionEvent`** 只读属性是识别器认出这个手势的那一刻的触摸事件。

## 值

一个 [`MotionEvent`](../motion-event.md)，或者 `null`。

- 可读：是。
- 可写：否。给它赋值抛 `TypeError`。
- 识别器派发的事件里，它不是 `null`。位置相对识别器所在的视图，单位是 dp。
- 它的 `type` 说明是哪一种触摸事件：[`down`](../gesture-detector/down-event.md) 带的是 `'touchstart'`，[`pan`](../gesture-detector/pan-event.md) 带的是 `'touchmove'`，[`fling`](../gesture-detector/fling-event.md) 带的是 `'touchend'`，[`doubletapevent`](../gesture-detector/doubletapevent-event.md) 靠它说明是第二下的按下、移动还是抬起。
- 用 [`new GestureDetectorEvent()`](constructor.md) 创建时没给，是 `null`。

## 示例

```js
const card = new TextView();
const detector = new GestureDetector();
detector.addEventListener('singletapup', (e) => {
  const touch = e.motionEvent;
  if (touch === null) return;
  const p = touch.pointers[0];
  const half = p.x < 100 ? '左边' : '右边';
  console.log('点在了', half);
});
detector.view = card;
```

**效果**：`card` 放进页面后，点它离左边 100 dp 以内的地方，输出 `点在了 左边`，否则输出 `点在了 右边`。

## 对应的 Android API

`GestureDetector.OnGestureListener`、`OnDoubleTapListener` 的回调收到的 `MotionEvent` 参数。`onScroll`、`onFling` 收到的第二个参数 `e2` 也是它。

## 参见

- [`MotionEvent`](../motion-event.md)
- [`GestureDetectorPanEvent`：`downEvent`](../gesture-detector-pan-event/downevent.md)：按下那一刻的触摸事件
