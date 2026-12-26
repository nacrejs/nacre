---
type: reference
native: "android.view.GestureDetector.OnGestureListener#onScroll"
---

# `GestureDetector`：`pan` 事件

**`pan`** 事件在手指拖动时派发：手指按下后移动超过 [`touchSlop`](../view-configuration/touchslop.md) 开始，之后手指每移动一次派发一次。

## 语法

```
detector.addEventListener('pan', (event) => { })
```

## 事件对象

[`GestureDetectorPanEvent`](../gesture-detector-pan-event.md)，除 `type`、`target` 外带四个字段：

**[`motionEvent`](../gesture-detector-event/motionevent.md)**

这一次移动的触摸事件，`type` 是 `'touchmove'`。

**[`downEvent`](../gesture-detector-pan-event/downevent.md)**

手指按下那一刻的触摸事件。

**[`deltaX`](../gesture-detector-pan-event/deltax.md)**、**[`deltaY`](../gesture-detector-pan-event/deltay.md)**

从上一次 `pan` 到这一次，手指往右、往下移动了多少，dp。第一次 `pan` 从按下的位置算起，所以把所有 `pan` 的 `deltaX` 加起来，就是手指从按下的位置到最后一次 `pan` 走过的水平距离。

可以取消：`cancelable` 是 `true`，调用 `preventDefault()` 会取消宿主视图这次手势的默认按压态与点击。

## 什么时候派发

- 手指按下后移动超过 `touchSlop`（Pixel 6 上是 8 dp）开始派发，之后每收到一次移动派发一次。
- 拖动结束时没有专门的事件：抬起时如果移动得够快，派发 [`fling`](fling-event.md)；要在抬起时做事，监听视图的 [`touchend`](../view/touchend-event.md) 和 [`touchcancel`](../view/touchcancel-event.md)。
- 当场派发。识别器的 [`view`](view.md) 放进页面之后才派发。

在 Pixel 6（Android 17）上，305 毫秒滑过 300 像素，依次是 `down`、26 个 `pan`、`fling`。

## 示例

识别器挂在不动的父视图上，移动它里面的子视图：

```js
const area = new FrameLayout();
const sticker = new TextView();
sticker.text = '拖我';
sticker.textSize = 24;
area.addView(sticker);

const detector = new GestureDetector();
detector.addEventListener('pan', (e) => {
  sticker.translationX += e.deltaX;
  sticker.translationY += e.deltaY;
});
detector.view = area;
```

**效果**：`area` 放进页面后，手指在 `area` 上拖动，`sticker` 跟着手指移动同样的距离。

`deltaX`、`deltaY` 是相对识别器所在视图量的。识别器挂在被移动的视图自己身上时，视图一动，手指相对它的位置也跟着变，量出来的距离就不对了，所以挂在不动的父视图上。

## 对应的 Android API

`GestureDetector.OnGestureListener.onScroll(e1, e2, distanceX, distanceY)`。名字改成了 `pan`。Java 的 `distanceX` 是上一次减这一次、单位是像素；`deltaX` 是这一次减上一次、单位是 dp，正负号和 `distanceX` 相反。

## 参见

- [`GestureDetectorPanEvent`](../gesture-detector-pan-event.md)
- [`fling`](fling-event.md)：松手时移动得很快
- [响应触摸和手势](../../guides/touch.md#拖动和快速滑动)
