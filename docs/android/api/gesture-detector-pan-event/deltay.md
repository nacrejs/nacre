---
type: reference
native: "android.view.GestureDetector.OnGestureListener#onScroll"
---

# `GestureDetectorPanEvent`：`deltaY` 属性

**`deltaY`** 只读属性是从上一次 `pan` 到这一次，手指在竖直方向上移动了多少，单位是 dp，往下是正。

## 值

数，可以是小数和负数。

- 可读：是。
- 可写：否。给它赋值抛 `TypeError`。
- 往下移动是正数，往上是负数。
- 一次拖动的第一个 `pan` 从按下的位置算起，所有 `pan` 的 `deltaY` 加起来，是手指从按下的位置到最后一个 `pan` 走过的竖直距离。
- 相对识别器所在的视图量。识别器挂在一个会跟着移动的视图上时，量出来的不是手指在屏幕上走的距离：把识别器挂在不动的父视图上。
- 用 [`new GestureDetectorPanEvent()`](constructor.md) 创建时没给，是 `0`。

## 示例

```js
const sheetArea = new FrameLayout();
const sheet = new View();
sheetArea.addView(sheet);

const detector = new GestureDetector();
detector.addEventListener('pan', (e) => {
  sheet.translationY = Math.max(0, sheet.translationY + e.deltaY);
});
detector.view = sheetArea;
```

**效果**：`sheetArea` 放进页面后，往下拖，`sheet` 跟着往下移；往上拖回到原来的位置为止，不会再往上。

## 对应的 Android API

`GestureDetector.OnGestureListener.onScroll(e1, e2, distanceX, distanceY)` 的 `distanceY`。`deltaY` 等于 `-distanceY` 换成 dp。

## 参见

- [`deltaX`](deltax.md)
- [`pan`](../gesture-detector/pan-event.md)
