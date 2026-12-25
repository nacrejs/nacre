---
type: reference
native: "android.view.ScaleGestureDetector#getScaleFactor"
---

# `ScaleGestureEvent`：`scaleFactor` 属性

**`scaleFactor`** 只读属性是这一步和上一步比的缩放倍数：大于 1 是放大，小于 1 是缩小。

## 值

数，大于 0，没有单位。

- 可读：是。
- 可写：否。给它赋值抛 `TypeError`。
- 每一步都相对上一步。把从 `scalebegin` 起每一步的 `scaleFactor` 乘起来，是从开始缩放到现在的总倍数。
- 两根手指缩放时，大约是 `currentSpan / previousSpan`。
- 快速缩放时往下拖大于 1，往上拖小于 1。它不是两次距离之比，`currentSpan`、`previousSpan` 推不出它。在 Pixel 6（Android 17）上，点一下、第二下按住往下拖 300 像素，最后一个 `scale` 的 `scaleFactor` 是 1.0145。
- 用 [`new ScaleGestureEvent()`](constructor.md) 创建时没给，是 `1`。

## 示例

```js
const area = new FrameLayout();
const photo = new View();
area.addView(photo);
let total = 1;
const scaler = new ScaleGestureDetector();
scaler.addEventListener('scalebegin', () => {
  total = 1;
});
scaler.addEventListener('scale', (e) => {
  total *= e.scaleFactor;
  console.log('这次缩放到现在一共', total.toFixed(2), '倍');
});
scaler.view = area;
```

**效果**：`area` 放进页面后，每次缩放从 1 倍算起，控制台输出到这一步为止一共放大或缩小了多少倍。

## 对应的 Android API

`ScaleGestureDetector.getScaleFactor()`。

## 参见

- [`ScaleGestureEvent`](../scale-gesture-event.md)
- [`scale`](../scale-gesture-detector/scale-event.md)
