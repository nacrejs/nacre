---
type: reference
native: "UIScrollViewDelegate scrollViewWillBeginZooming:withView:"
---

# `UIScrollView`：`zoombegin` 事件

**`zoombegin`** 事件在用户开始双指捏合、或者一次带动画的缩放开始时派发。

## 语法

```
scroller.addEventListener('zoombegin', (event) => { })
```

## 事件对象

`Event`。只有 `type` 和 `target`（这个滚动视图），不带别的数据。不能取消。正在缩放的视图从 [`viewForZooming`](viewforzooming.md) 读。

## 什么时候派发

- 带动画的 [`setZoomScale()`](setzoomscale.md) 和 [`zoomToRect()`](zoomtorect.md) 会派发，用户开始双指捏合时也会派发。
- 不带动画的缩放不派发。
- 没有 `viewForZooming` 时不派发。
- 一次带动画的缩放，顺序是 `zoombegin` → [`zoom`](zoom-event.md) → [`zoomend`](zoomend-event.md)。
- 在事情发生之后、当前这段 JS 执行完之后派发。
- 没有监听器时没有开销。

## 示例

```js
const scroller = new UIScrollView();
const picture = new UIView();
picture.frame = new CGRect(0, 0, 300, 400);
scroller.addSubview(picture);
scroller.viewForZooming = picture;
scroller.maximumZoomScale = 4;

scroller.addEventListener('zoombegin', () => console.log('开始缩放'));
scroller.addEventListener('zoomend', () => console.log('缩放结束', scroller.zoomScale));
scroller.setZoomScale(2, { animated: true });
```

**效果**：先输出 `开始缩放`，动画结束后输出 `缩放结束 2`（滚动视图需放在已显示的页面中）。

## 对应的 iOS API

`UIScrollViewDelegate` 的 `scrollViewWillBeginZooming:withView:`。参数 `view` 改读 `viewForZooming`。

## 参见

- [`zoomend`](zoomend-event.md)
- [`zoom`](zoom-event.md)
