---
type: reference
native: "UIScrollViewDelegate viewForZoomingInScrollView:"
---

# `UIScrollView`：`viewForZooming` 属性

**`viewForZooming`** 属性是滚动视图缩放时放大、缩小的那个子视图。没有设它，滚动视图就不缩放。

## 值

[`UIView`](../ui-view.md)，或者 `null`。

- 可读，可写。
- 默认值是 `null`：不缩放。双指捏合没有反应，[`setZoomScale()`](setzoomscale.md)、[`zoomToRect()`](zoomtorect.md) 和写 [`zoomScale`](zoomscale.md) 都不起作用，`zoomScale` 一直读出 `1`（实测）。
- 写进去读得回来，读出的是写进去的那个对象，自己写的 `UIView` 子类的实例也一样（实测）。
- 通常设成滚动视图里唯一的那个内容视图。缩放时系统改这个视图的大小（它的 `frame` 跟着变），并把 [`contentSize`](contentsize.md) 设成缩放后的大小：300 × 400 pt 的视图放大到 `2`，`frame` 和 `contentSize` 都是 600 × 800 pt（实测）。
- 要能缩放，还要让 [`minimumZoomScale`](minimumzoomscale.md) 小于 [`maximumZoomScale`](maximumzoomscale.md)。两个默认都是 `1`。
- 滚动视图不持有这个视图。它通常是滚动视图的子视图，由视图树持有。设的视图不在任何视图树里、别处也没有引用它时，它会被回收，之后读出 `null`（实测）。
- 换成另一个视图之后，缩放的是新的那个（实测）。
- 滚动视图还没放进页面时也能缩放（实测）。
- 正在缩放时设成 `null`：视图保持当时的大小，`zoomScale` 读出 `1`，之后的 `setZoomScale()` 不起作用（实测）。要回到原来的大小，先 `setZoomScale(1)` 再清空。
- 只有 App 自己的代码改它，没有变化事件。

### 写错时

写的不是原生对象，抛 `TypeError`（实测）：

```
TypeError: viewForZooming needs a native object or null, got "content"
```

写的是原生对象但不是视图，抛 `TypeError`（实测）：

```
TypeError: viewForZooming needs a UIView or null
```

写错时值不变。写 `undefined` 等于写 `null`（实测）。

## 示例

### 让一张图可以双指缩放

```js
const scroller = new UIScrollView();
scroller.frame = new CGRect(0, 100, 300, 400);
const picture = new UIView();
picture.frame = new CGRect(0, 0, 300, 400);
picture.backgroundColor = UIColor.systemBlueColor;
scroller.addSubview(picture);
scroller.contentSize = new CGSize(300, 400);

scroller.viewForZooming = picture;
scroller.minimumZoomScale = 1;
scroller.maximumZoomScale = 4;
```

**效果**：滚动视图放进页面之后，用两根手指在蓝色区域上张开，它放大，最大到 4 倍；放大之后可以拖着看各个部分；两指捏拢缩回原来的大小。双指捏合**未在模拟器验证**。

### 用代码缩放

```js
const scroller = new UIScrollView();
const picture = new UIView();
picture.frame = new CGRect(0, 0, 300, 400);
scroller.addSubview(picture);
scroller.maximumZoomScale = 4;

scroller.setZoomScale(2);
console.log(scroller.zoomScale);
scroller.viewForZooming = picture;
scroller.setZoomScale(2);
console.log(scroller.zoomScale, picture.frame.width);
```

**结果**：先输出 `1`：没有 `viewForZooming` 时缩放不起作用。再输出 `2 600`（实测）。

## 对应的 iOS API

`UIScrollViewDelegate` 的 `viewForZoomingInScrollView:`。原生由委托方法返回要缩放的视图，这里预先设在属性上，系统来问时运行时照着回答。不用设 `delegate`。

## 参见

- [`zoomScale`](zoomscale.md)
- [`zoom`](zoom-event.md) 事件
- [双指缩放内容](../../guides/scrolling.md#双指缩放内容)
