---
type: reference
native: "UIScrollViewDelegate scrollViewDidZoom:"
---

# `UIScrollView`：`zoom` 事件

**`zoom`** 事件在缩放比例变了时派发。

## 语法

```
scroller.addEventListener('zoom', (event) => { })
```

## 事件对象

`Event`。只有 `type` 和 `target`（这个滚动视图），不带别的数据。不能取消。缩放比例从 [`zoomScale`](zoomscale.md) 读。

## 什么时候派发

- 双指捏合、[`setZoomScale()`](setzoomscale.md)、[`zoomToRect()`](zoomtorect.md)、写 `zoomScale` 都会派发。
- 只在真的缩放时派发：没有 [`viewForZooming`](viewforzooming.md) 时什么都不派发。
- **会合并。** 上一个 `zoom` 还没派发时又发生的缩放，不再另外派发。例如，同一段代码里连着缩放三次，只会收到一个 `zoom`，回调里读到的是最后的比例。
- 不带动画的缩放只派发 `zoom`，没有 [`zoombegin`](zoombegin-event.md) 和 [`zoomend`](zoomend-event.md)。
- 带动画的缩放，`zoom` 在动画开始时派发一次，那时 `zoomScale` 已经是终点的值，动画过程中不再派发。顺序是 `zoombegin` → `zoom` → `zoomend`。
- 缩放通常也改滚动位置，所以 [`scroll`](scroll-event.md) 一般会一起来。
- 在事情发生之后、当前这段 JS 执行完之后派发。回调执行时滚动视图的状态已经是新的。
- 没有监听器时没有开销。

## 示例

```js
const scroller = new UIScrollView();
const picture = new UIView();
picture.frame = new CGRect(0, 0, 300, 400);
scroller.addSubview(picture);
scroller.viewForZooming = picture;
scroller.maximumZoomScale = 4;

scroller.addEventListener('zoom', () => console.log(scroller.zoomScale));
scroller.setZoomScale(1.5);
scroller.setZoomScale(2.5);
```

**结果**：输出一次 `2.5`。两次缩放在同一段代码里，合并成一个事件。

## 对应的 iOS API

`UIScrollViewDelegate` 的 `scrollViewDidZoom:`。

## 参见

- [`zoomScale`](zoomscale.md)
- [`zoombegin`](zoombegin-event.md)、[`zoomend`](zoomend-event.md)
