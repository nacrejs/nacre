---
type: reference
native: "android.view.ScaleGestureDetector#isInProgress"
---

# `ScaleGestureDetector`：`isInProgress` 属性

**`isInProgress`** 只读属性表示识别器现在是不是正在缩放：从 [`scalebegin`](scalebegin-event.md) 到 [`scaleend`](scaleend-event.md) 之间是 `true`。

## 值

布尔值，或者 `null`。

- 可读：是。每次读都问系统，读到的是这一刻的状态。
- 可写：否。给它赋值抛 `TypeError`。
- [`view`](view.md) 是 `null`，或者视图不在页面上时，识别器没有在工作，是 `null`。
- 视图在页面上、没有在缩放时是 `false`。
- 正在缩放时是 `true`。
- 回调执行时事件是同步派发的：在 `scalebegin` 与 `scale` 中读到 `true`，在 `scaleend` 中读到 `false`。

在 Pixel 6（Android 17）上实测：视图挂上时是 `false`，快速缩放结束之后是 `false`，视图拿下来是 `null`，放回去又是 `false`。

## 示例

```js
const area = new FrameLayout();
const scaler = new ScaleGestureDetector();
scaler.view = area;
console.log(scaler.isInProgress);
```

**结果**：控制台输出 `null`：`area` 还没放进页面。放进页面之后再读是 `false`。

## 对应的 Android API

`ScaleGestureDetector.isInProgress()`。识别器没有在工作时，这里是 `null`。

## 参见

- [`scalebegin`](scalebegin-event.md)、[`scaleend`](scaleend-event.md)
