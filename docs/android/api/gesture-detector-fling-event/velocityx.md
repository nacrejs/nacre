---
type: reference
native: "android.view.GestureDetector.OnGestureListener#onFling"
---

# `GestureDetectorFlingEvent`：`velocityX` 属性

**`velocityX`** 只读属性是手指抬起时在水平方向上的速度，单位是 dp/秒，往右是正。

## 值

数，可以是负数。

- 可读：是。
- 可写：否。给它赋值抛 `TypeError`。
- 往右是正数，往左是负数。
- 识别器派发的 `fling` 里，至少有一个方向的速度大小超过 [`minimumFlingVelocity`](../view-configuration/minimumflingvelocity.md)，每个方向的大小不超过 [`maximumFlingVelocity`](../view-configuration/maximumflingvelocity.md)。
- 在 Pixel 6（Android 17）上，305 毫秒往右滑过 300 像素，读到 380.9 dp/秒。
- 用 [`new GestureDetectorFlingEvent()`](constructor.md) 创建时没给，是 `0`。

## 示例

```js
const pager = new FrameLayout();
let page = 0;
const detector = new GestureDetector();
detector.addEventListener('fling', (e) => {
  if (Math.abs(e.velocityX) < Math.abs(e.velocityY)) return;
  page += e.velocityX < 0 ? 1 : -1;
  console.log('翻到第', page, '页');
});
detector.view = pager;
```

**效果**：`pager` 放进页面后，很快地往左甩，页码加一；往右甩，页码减一。竖着甩不翻页。

## 对应的 Android API

`GestureDetector.OnGestureListener.onFling(e1, e2, velocityX, velocityY)` 的 `velocityX`。Java 是像素每秒，这里换成了 dp/秒。

## 参见

- [`velocityY`](velocityy.md)
- [单位](../units.md#速度dp-每秒)
