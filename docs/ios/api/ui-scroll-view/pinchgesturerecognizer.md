---
type: reference
native: UIScrollView.pinchGestureRecognizer
---

# `UIScrollView`：`pinchGestureRecognizer` 属性

**`pinchGestureRecognizer`** 属性是滚动视图用来识别双指捏合的手势识别器。

## 值

[`UIPinchGestureRecognizer`](../ui-gesture-recognizer.md)，或者 `null`。

- 只读。给它赋值抛 `TypeError`。
- 不能缩放时（最小和最大比例都是 `1`）可能是 `null`，也可能是手势识别器对象。
- [`minimumZoomScale`](minimumzoomscale.md) 小于 [`maximumZoomScale`](maximumzoomscale.md) 时不是 `null`，设没设 [`viewForZooming`](viewforzooming.md) 都一样。没有 `viewForZooming` 时它在，但捏合不缩放。

## 示例

```js
const scroller = new UIScrollView();
scroller.minimumZoomScale = 0.5;
scroller.maximumZoomScale = 4;
console.log(scroller.pinchGestureRecognizer === null);
```

**结果**：滚动视图在显示着的页面里时，输出 `false`。

## 对应的 iOS API

`UIScrollView.pinchGestureRecognizer`。

## 参见

- [`zoomScale`](zoomscale.md)
- [`viewForZooming`](viewforzooming.md)
