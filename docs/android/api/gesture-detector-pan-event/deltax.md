---
type: reference
native: "android.view.GestureDetector.OnGestureListener#onScroll"
---

# `GestureDetectorPanEvent`：`deltaX` 属性

**`deltaX`** 只读属性是从上一次 `pan` 到这一次，手指在水平方向上移动了多少，单位是 dp，往右是正。

## 值

数，可以是小数和负数。

- 可读：是。
- 可写：否。给它赋值抛 `TypeError`。
- 往右移动是正数，往左是负数。
- 一次拖动的第一个 `pan` 从按下的位置算起。所以所有 `pan` 的 `deltaX` 加起来，就是手指从按下的位置到最后一个 `pan` 走过的水平距离：在 Pixel 6（Android 17）上实测是这样。
- 相对识别器所在的视图量。识别器挂在一个会跟着移动的视图上时，量出来的不是手指在屏幕上走的距离：把识别器挂在不动的父视图上。
- 用 [`new GestureDetectorPanEvent()`](constructor.md) 创建时没给，是 `0`。

## 示例

```js
const track = new FrameLayout();
const thumb = new View();
thumb.layout = { width: 40, height: 40 };
track.addView(thumb);

const detector = new GestureDetector();
detector.addEventListener('pan', (e) => {
  thumb.translationX = Math.max(0, Math.min(280, thumb.translationX + e.deltaX));
});
detector.view = track;
```

**效果**：`track` 放进页面后，左右拖动，`thumb` 跟着手指横着移动，限制在 0 到 280 dp 之间。

## 对应的 Android API

`GestureDetector.OnGestureListener.onScroll(e1, e2, distanceX, distanceY)` 的 `distanceX`。`distanceX` 是上一次减这一次、单位是像素；`deltaX` 是这一次减上一次、单位是 dp：`deltaX` 等于 `-distanceX` 换成 dp。

## 参见

- [`deltaY`](deltay.md)
- [`pan`](../gesture-detector/pan-event.md)
