---
type: reference
native: "android.view.GestureDetector.OnGestureListener#onFling"
---

# `GestureDetector`：`fling` 事件

**`fling`** 事件在手指移动得很快时抬起派发，带着抬起那一刻的速度。

## 语法

```
detector.addEventListener('fling', (event) => { })
```

## 事件对象

[`GestureDetectorFlingEvent`](../gesture-detector-fling-event.md)，除 `type`、`target` 外带四个字段：

**[`motionEvent`](../gesture-detector-event/motionevent.md)**

抬起的触摸事件，`type` 是 `'touchend'`。

**[`downEvent`](../gesture-detector-fling-event/downevent.md)**

手指按下那一刻的触摸事件。

**[`velocityX`](../gesture-detector-fling-event/velocityx.md)**、**[`velocityY`](../gesture-detector-fling-event/velocityy.md)**

抬起时的速度，dp/秒，往右、往下是正。

可以取消：`cancelable` 是 `true`，调用 `preventDefault()` 会取消宿主视图这次手势的默认按压态与点击。

## 什么时候派发

- 手指抬起时，速度超过 [`minimumFlingVelocity`](../view-configuration/minimumflingvelocity.md)（Pixel 6 上约 50 dp/秒）才派发。慢慢拖完再抬起，不派发。
- 一段手势最多派发一次，是这段手势里识别器的最后一个事件。
- 当场派发。识别器的 [`view`](view.md) 放进页面之后才派发。

在 Pixel 6（Android 17）上，305 毫秒往右滑过 300 像素，`velocityX` 是 380.9 dp/秒；同一段触摸交给 [`VelocityTracker`](../velocity-tracker.md) 算出 381.3 dp/秒。

## 示例

```js
const area = new FrameLayout();
const card = new TextView();
card.text = '甩我';
area.addView(card);

const detector = new GestureDetector();
detector.addEventListener('pan', (e) => {
  card.translationX += e.deltaX;
});
detector.addEventListener('fling', (e) => {
  // 按松手时的速度再滑 0.2 秒的距离
  card.animate({ translationX: card.translationX + e.velocityX * 0.2 }, { duration: 200 });
});
detector.view = area;
```

**效果**：`area` 放进页面后，手指左右拖动 `card`；很快地甩出去时，`card` 顺着方向再滑一段，甩得越快滑得越远。

## 对应的 Android API

`GestureDetector.OnGestureListener.onFling(e1, e2, velocityX, velocityY)`。速度从像素每秒换成了 dp/秒。

## 参见

- [`GestureDetectorFlingEvent`](../gesture-detector-fling-event.md)
- [`pan`](pan-event.md)
- [`VelocityTracker`](../velocity-tracker.md)：任何时候都能算速度
