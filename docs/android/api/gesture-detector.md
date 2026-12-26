---
type: reference
native: android.view.GestureDetector
status: partial
---

# `GestureDetector`

**`GestureDetector`** 表示一个手势识别器：它看一个视图上的触摸，认出点一下、点两下、长按、拖动和快速滑动，认出来时派发对应的事件。

识别器不用 App 喂触摸事件。把视图写进它的 [`view`](gesture-detector/view.md)，视图放进页面之后，这个视图上的触摸由运行时交给它。判断用的阈值（多远算拖动、多久算长按、两下隔多久算双击）是系统的，和那个页面上的 [`ViewConfiguration`](view-configuration.md) 一致。

**继承关系**：[`EventTarget`](event-target.md) → `GestureDetector`

怎么区分单击和双击、怎么拖动一个视图，见指南[响应触摸和手势](../guides/touch.md)。

## 构造函数

[`GestureDetector()`](gesture-detector/constructor.md)

创建一个识别器，还没挂在任何视图上。

## 实例属性

| 属性 | 说明 |
| --- | --- |
| [`view`](gesture-detector/view.md) | 识别哪个视图上的触摸 |
| [`isLongpressEnabled`](gesture-detector/islongpressenabled.md) | 按住不动算不算长按 |

## 事件

都在触发手势回调时同步派发且可以取消：调用 `e.preventDefault()` 会取消宿主视图这次手势的默认按压态与 `click`。

| 事件 | 事件对象 | 什么时候派发 |
| --- | --- | --- |
| [`down`](gesture-detector/down-event.md) | [`GestureDetectorEvent`](gesture-detector-event.md) | 手指按下 |
| [`showpress`](gesture-detector/showpress-event.md) | `GestureDetectorEvent` | 按下之后没动、也没抬起，过了 `ViewConfiguration.tapTimeout` |
| [`singletapup`](gesture-detector/singletapup-event.md) | `GestureDetectorEvent` | 点一下之后抬起 |
| [`pan`](gesture-detector/pan-event.md) | [`GestureDetectorPanEvent`](gesture-detector-pan-event.md) | 手指在拖动 |
| [`fling`](gesture-detector/fling-event.md) | [`GestureDetectorFlingEvent`](gesture-detector-fling-event.md) | 手指移动得很快时抬起 |
| [`longpress`](gesture-detector/longpress-event.md) | `GestureDetectorEvent` | 按住不动够久 |
| [`singletapconfirmed`](gesture-detector/singletapconfirmed-event.md) | `GestureDetectorEvent` | 点了一下，之后没有第二下 |
| [`doubletap`](gesture-detector/doubletap-event.md) | `GestureDetectorEvent` | 点两下的第二下按下 |
| [`doubletapevent`](gesture-detector/doubletapevent-event.md) | `GestureDetectorEvent` | 点两下的第二下里的每一个触摸事件 |

## 识别器挂在视图上

- **一个识别器只看一个视图，一个视图可以挂几个识别器。** 把识别器的 `view` 写成另一个视图，是把它移过去；写 `null` 是拿下来。
- **视图放进页面之后识别器才开始工作。** 视图拿下来，识别器停下；放回去，接着工作。视图自由时就能写 `view`、加监听器。
- **视图持有它的识别器。** 识别器挂上之后，不用另外保存它的引用，监听器一直有效。
- **识别器上有监听器时，视图拿下整段手势。** 手指在这个视图上按下之后，移动和抬起都交给它，父视图收不到，和视图自己听着触摸事件一样。能滚动的父视图仍然能在中途拿走手势，见 [`disallowsParentIntercept`](view/disallowsparentintercept.md)。
- 视图上的 [`click`](view/click-event.md)、[`longclick`](view/longclick-event.md) 照常派发。

## 事件的顺序

在 Pixel 6（Android 17）上实测：

| 手势 | 依次派发的事件 |
| --- | --- |
| 点一下 | `down`、`singletapup`，300 毫秒后 `singletapconfirmed` |
| 点两下 | `down`、`singletapup`、`doubletap`、`doubletapevent`、`down`、`doubletapevent` |
| 按住不动 | `down`、`showpress`、`longpress` |
| 按住不动，`isLongpressEnabled` 是 `false` | `down`、`showpress` |
| 滑一下 | `down`、若干个 `pan`、`fling` |

300 毫秒是这台手机上的 [`ViewConfiguration.doubleTapTimeout`](view-configuration/doubletaptimeout.md)。

## 示例

### 区分点一下和点两下

从空白 App 开始。

```js
application.addEventListener('activitycreate', (e) => {
  const photo = new TextView();
  photo.text = '点一下或者点两下';
  photo.textSize = 24;

  const detector = new GestureDetector();
  detector.addEventListener('singletapconfirmed', () => {
    console.log('点了一下');
  });
  detector.addEventListener('doubletap', () => {
    console.log('点了两下');
  });
  detector.view = photo;

  e.activity.contentView = photo;
});
```

**效果**

- 点一下，约 300 毫秒后控制台输出 `点了一下`。
- 很快地点两下，控制台只输出 `点了两下`。

## 对应的 Android API

| Java | JS |
| --- | --- |
| `new GestureDetector(context, listener)` | `new GestureDetector()`，再 `addEventListener()` |
| 在 `onTouchEvent` 或 `OnTouchListener` 里调 `detector.onTouchEvent(event)` | `detector.view = view` |
| `detector.setIsLongpressEnabled(false)` | `detector.isLongpressEnabled = false` |
| `OnGestureListener.onDown` / `onShowPress` / `onSingleTapUp` / `onScroll` / `onFling` / `onLongPress` | `down` / `showpress` / `singletapup` / `pan` / `fling` / `longpress` 事件 |
| `OnDoubleTapListener.onSingleTapConfirmed` / `onDoubleTap` / `onDoubleTapEvent` | `singletapconfirmed` / `doubletap` / `doubletapevent` 事件 |

Java 的回调要返回「处理了没有」；这里在手势触发时同步派发，调用 `preventDefault()` 可取消宿主视图本次默认按压与点击。

## 参见

- [响应触摸和手势](../guides/touch.md)
- [`ScaleGestureDetector`](scale-gesture-detector.md)：认出双指缩放
- [`ViewConfiguration`](view-configuration.md)：识别器用的阈值
- [`MotionEvent`](motion-event.md)：事件上带的触摸事件
