---
type: reference
native: "UIScrollViewDelegate scrollViewDidEndZooming:withView:atScale:"
---

# `UIScrollView`：`zoomend` 事件

**`zoomend`** 事件在双指捏合结束、或者一次带动画的缩放结束时派发。

## 语法

```
scroller.addEventListener('zoomend', (event) => { })
```

## 事件对象

`Event`。只有 `type` 和 `target`（这个滚动视图），不带别的数据。不能取消。缩放停下时的比例从 [`zoomScale`](zoomscale.md) 读，正在缩放的视图从 [`viewForZooming`](viewforzooming.md) 读。

## 什么时候派发

- 带动画的 [`setZoomScale()`](setzoomscale.md) 和 [`zoomToRect()`](zoomtorect.md) 在动画结束后派发，回调里读到的 `zoomScale` 是终点的值。
- 用户捏合后松手，缩放比例超出范围时先弹回范围内，弹回之后才派发。
- 不带动画的缩放不派发。没有 `viewForZooming` 时不派发。
- 一次带动画的缩放，顺序是 [`zoombegin`](zoombegin-event.md) → [`zoom`](zoom-event.md) → `zoomend`。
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

scroller.addEventListener('zoomend', () => {
  console.log('停在', scroller.zoomScale);
});
scroller.zoomToRect(new CGRect(0, 0, 150, 200), { animated: true });
```

**效果**：动画结束后输出 `停在 2`：150 × 200 pt 的矩形放大到 2 倍正好占满 300 × 400 pt 的可视区（滚动视图需放在已显示的页面中）。

## 对应的 iOS API

`UIScrollViewDelegate` 的 `scrollViewDidEndZooming:withView:atScale:`。参数 `view` 改读 `viewForZooming`，`scale` 改读 `zoomScale`。

## 参见

- [`zoombegin`](zoombegin-event.md)
- [`zoom`](zoom-event.md)
