---
type: reference
native: "android.view.ScaleGestureDetector#setQuickScaleEnabled"
---

# `ScaleGestureDetector`：`isQuickScaleEnabled` 属性

**`isQuickScaleEnabled`** 属性表示认不认一根手指的快速缩放：点一下，第二下按住不抬起，往下拖放大、往上拖缩小。

## 值

布尔值。

- 可读：是。
- 可写：是。任何时候都能写，识别器没挂在视图上时也能写。
- 默认值：`true`。
- `true`：认快速缩放，派发 `scalebegin`、`scale`、`scaleend`。
- `false`：点一下、第二下按住拖动，不派发缩放的事件。两根手指的缩放照常认。
- 写进去的值按真假转换：`0` 得到 `false`，`'false'` 得到 `true`。

在 Pixel 6（Android 17）上实测：`true` 时，点一下、第二下按住往下拖 300 像素，依次是 `scalebegin`、33 个 `scale`、`scaleend`，最后一个 `scaleFactor` 是 1.0145；写成 `false` 之后同样做一遍，没有缩放的事件。

## 示例

```js
const area = new FrameLayout();
const scaler = new ScaleGestureDetector();
scaler.isQuickScaleEnabled = false;
scaler.addEventListener('scale', (e) => {
  console.log(e.scaleFactor);
});
scaler.view = area;
```

**效果**：`area` 放进页面后，只有两根手指缩放时输出倍数；点一下、第二下按住拖动时什么都不输出。

## 对应的 Android API

`ScaleGestureDetector.setQuickScaleEnabled(boolean)` 和 `isQuickScaleEnabled()`。

## 参见

- [`isStylusScaleEnabled`](isstylusscaleenabled.md)
- [`scale`](scale-event.md)
