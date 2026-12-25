---
type: reference
native: android.view.VelocityTracker
status: partial
---

# `VelocityTracker`

**`VelocityTracker`** 根据交给它的一串触摸事件，算出手指现在移动得有多快。速度的单位是 dp/秒。

常见的用法是手指抬起时读速度，决定松手后要不要接着滑出去、滑多远。触摸事件由 App 在 [`touchstart`](view/touchstart-event.md)、[`touchmove`](view/touchmove-event.md)、[`touchend`](view/touchend-event.md) 的监听器里交给它，也可以交自己用 [`new MotionEvent()`](motion-event/constructor.md) 造的事件。

它不属于任何视图或页面，什么时候都能用。没有引用之后自动回收，不需要手动释放。

**继承关系**：`VelocityTracker` 不继承别的类。

## 构造函数

[`VelocityTracker()`](velocity-tracker/constructor.md)

创建一个还没有记录任何数据的 `VelocityTracker`。

## 实例方法

| 方法 | 说明 |
| --- | --- |
| [`addMovement()`](velocity-tracker/addmovement.md) | 记下一个触摸事件 |
| [`getVelocity()`](velocity-tracker/getvelocity.md) | 读一根手指现在的速度 |
| [`clear()`](velocity-tracker/clear.md) | 忘掉记下的全部数据 |

## 示例

### 读松手时的速度

从空白 App 开始。

```js
application.addEventListener('activitycreate', (e) => {
  const strip = new TextView();
  strip.text = '在这里滑一下';
  strip.textSize = 24;

  const tracker = new VelocityTracker();
  strip.addEventListener('touchstart', (ev) => tracker.addMovement(ev));
  strip.addEventListener('touchmove', (ev) => tracker.addMovement(ev));
  strip.addEventListener('touchend', (ev) => {
    tracker.addMovement(ev);
    const v = tracker.getVelocity();
    if (v !== null) console.log('松手时的速度', Math.round(v.x), Math.round(v.y));
  });

  e.activity.contentView = strip;
});
```

**效果**：手指往右滑一下再抬起，控制台输出松手时的速度，第一个数是正的。在 Pixel 6（Android 17）上，305 毫秒滑过 300 像素读到约 381 dp/秒。

## 对应的 Android API

| Java | JS |
| --- | --- |
| `VelocityTracker.obtain()` | `new VelocityTracker()` |
| `tracker.recycle()` | 不需要 |
| `tracker.addMovement(event)` | `tracker.addMovement(event)` |
| `tracker.computeCurrentVelocity(1000, max)` 再 `getXVelocity(id)`、`getYVelocity(id)` | `tracker.getVelocity({ pointerId: id, maxVelocity: max })` 返回 `{ x, y }`，dp/秒 |
| 没有数据的手指读到 `0` | 没有数据的手指读到 `null` |
| `tracker.clear()` | `tracker.clear()` |

## 参见

- [响应触摸和手势](../guides/touch.md#松手时的速度)
- [`MotionEvent`](motion-event.md)：交给它的触摸事件
- [`GestureDetectorFlingEvent`](gesture-detector-fling-event.md)：识别器认出快速滑动时带的速度
- [单位](units.md#速度dp-每秒)
