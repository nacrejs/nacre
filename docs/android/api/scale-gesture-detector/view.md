---
type: reference
native: "android.view.ScaleGestureDetector#onTouchEvent"
---

# `ScaleGestureDetector`：`view` 属性

**`view`** 属性是识别器看的那个视图：这个视图放进页面之后，它上面的触摸交给识别器。

## 值

一个 [`View`](../view.md)，或者 `null`。

- 可读：是。
- 可写：是。任何时候都能写，视图自由时也能写。
- 默认值：`null`，不看任何视图。
- 写一个视图：识别器挂到这个视图上。视图放进页面之后，识别器开始工作，[`isInProgress`](isinprogress.md) 从 `null` 变成 `false`；视图拿下来，识别器停下，`isInProgress` 变回 `null`；放回去接着工作。
- 写另一个视图：识别器从原来的视图移到新的视图上。
- 写 `null` 或 `undefined`：识别器从视图上拿下来，读回 `null`。
- 一个视图可以挂几个识别器，比如再挂一个 [`GestureDetector`](../gesture-detector.md)，各自收到同样的触摸。
- 视图持有挂在它上面的识别器，挂上之后不用另外保存识别器的引用。
- 识别器上有监听器时，手指在这个视图上按下之后，整段手势交给这个视图，父视图收不到。
- 事件里的位置和距离相对这个视图量。要缩放的是一个子视图时，把识别器挂在不动的父视图上。

### 写错时

不是视图（普通对象、数）：抛 `TypeError: Failed to set the 'view' property on 'ScaleGestureDetector': the value is not of type 'View'.`，值不变。

## 示例

```js
const area = new FrameLayout();
const picture = new View();
area.addView(picture);

const scaler = new ScaleGestureDetector();
scaler.addEventListener('scale', (e) => {
  picture.scaleX *= e.scaleFactor;
  picture.scaleY *= e.scaleFactor;
});
scaler.view = area;
```

**效果**：`area` 放进页面后，在 `area` 上缩放，`picture` 跟着放大缩小。

## 对应的 Android API

Java 要在视图的 `onTouchEvent()` 或 `OnTouchListener` 里自己调 `detector.onTouchEvent(event)`。这里写 `detector.view = view`，触摸由运行时交给识别器。

## 参见

- [`ScaleGestureDetector`](../scale-gesture-detector.md#识别器挂在视图上)
- [`GestureDetector`：`view`](../gesture-detector/view.md)
