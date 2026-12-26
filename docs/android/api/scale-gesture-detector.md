---
type: reference
native: android.view.ScaleGestureDetector
status: partial
---

# `ScaleGestureDetector`

**`ScaleGestureDetector`** 表示一个缩放手势的识别器：它看一个视图上的触摸，认出两根手指张开、捏拢，以及一根手指的快速缩放，在缩放的每一步派发事件，带着这一步放大或缩小了多少。

快速缩放是一根手指的缩放：点一下，第二下按住不抬起，往下拖放大、往上拖缩小。

和 [`GestureDetector`](gesture-detector.md) 一样，识别器不用 App 喂触摸事件：把视图写进它的 [`view`](scale-gesture-detector/view.md)，视图放进页面之后，这个视图上的触摸由运行时交给它。

**继承关系**：[`EventTarget`](event-target.md) → `ScaleGestureDetector`

怎么用它缩放一张图，见指南[响应触摸和手势](../guides/touch.md#双指缩放)。

## 构造函数

[`ScaleGestureDetector()`](scale-gesture-detector/constructor.md)

创建一个识别器，还没挂在任何视图上。

## 实例属性

| 属性 | 说明 |
| --- | --- |
| [`view`](scale-gesture-detector/view.md) | 识别哪个视图上的触摸 |
| [`isInProgress`](scale-gesture-detector/isinprogress.md) <small>只读</small> | 现在是不是正在缩放 |
| [`isQuickScaleEnabled`](scale-gesture-detector/isquickscaleenabled.md) | 认不认一根手指的快速缩放 |
| [`isStylusScaleEnabled`](scale-gesture-detector/isstylusscaleenabled.md) | 认不认按住手写笔的按钮拖动来缩放 |

## 事件

事件对象都是 [`ScaleGestureEvent`](scale-gesture-event.md)。都在识别缩放时同步派发且可以取消：调用 `e.preventDefault()` 会取消宿主视图这次手势的默认按压态与 `click`。

| 事件 | 什么时候派发 |
| --- | --- |
| [`scalebegin`](scale-gesture-detector/scalebegin-event.md) | 开始缩放 |
| [`scale`](scale-gesture-detector/scale-event.md) | 缩放时手指移动了 |
| [`scaleend`](scale-gesture-detector/scaleend-event.md) | 缩放结束 |

## 识别器挂在视图上

- 一个识别器只看一个视图，一个视图可以挂几个识别器。把 `view` 写成另一个视图是移过去，写 `null` 是拿下来。
- 视图放进页面之后识别器才开始工作；视图拿下来，识别器停下，放回去接着工作。
- 视图持有它的识别器，挂上之后不用另外保存识别器的引用。
- 识别器上有监听器时，手指在这个视图上按下之后的整段手势都交给这个视图，父视图收不到。

缩放一个视图时，把识别器挂在它的父视图上，改子视图的 `scaleX`、`scaleY`。`focusX`、`focusY` 和几个距离都是相对识别器所在视图量的，所在视图自己被放大之后，同样的手指距离量出来会变小。

## 示例

### 缩放一个方块

从空白 App 开始。

```js
application.addEventListener('activitycreate', (e) => {
  const area = new FrameLayout();
  const box = new View();
  box.layout = { width: 160, height: 160 };
  box.background = new ColorDrawable('#3366cc');
  area.addView(box);

  let zoom = 1;
  const scaler = new ScaleGestureDetector();
  scaler.addEventListener('scale', (ev) => {
    zoom = Math.min(4, Math.max(0.5, zoom * ev.scaleFactor));
    box.scaleX = zoom;
    box.scaleY = zoom;
  });
  scaler.view = area;

  e.activity.contentView = area;
});
```

**效果**

- 页面上是一个 160 × 160 dp 的蓝色方块。
- 两根手指在页面上张开，方块变大；捏拢，方块变小。大小限制在原来的 0.5 到 4 倍之间。
- 在页面上点一下，第二下按住往下拖，方块变大。

## 对应的 Android API

| Java | JS |
| --- | --- |
| `new ScaleGestureDetector(context, listener)` | `new ScaleGestureDetector()`，再 `addEventListener()` |
| 在 `onTouchEvent` 或 `OnTouchListener` 里调 `detector.onTouchEvent(event)` | `detector.view = view` |
| `OnScaleGestureListener.onScaleBegin` / `onScale` / `onScaleEnd` | `scalebegin` / `scale` / `scaleend` 事件 |
| `detector.getScaleFactor()`、`getFocusX()` 等读数 | 事件对象上的 `scaleFactor`、`focusX` 等（dp） |
| `detector.isInProgress()` | `detector.isInProgress` |
| `setQuickScaleEnabled()` / `isQuickScaleEnabled()` | `isQuickScaleEnabled` |
| `setStylusScaleEnabled()` / `isStylusScaleEnabled()` | `isStylusScaleEnabled` |

Java 的 `onScaleBegin`、`onScale` 要返回布尔值；这里的事件同步派发，调用 `preventDefault()` 可取消宿主视图本次默认按压与点击，每一步的 `scaleFactor` 都相对上一步。

## 参见

- [响应触摸和手势](../guides/touch.md#双指缩放)
- [`ScaleGestureEvent`](scale-gesture-event.md)：事件对象
- [`GestureDetector`](gesture-detector.md)：点按、双击、拖动、快速滑动
