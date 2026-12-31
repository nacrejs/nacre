---
type: reference
native: android.view.VelocityTracker
---

# `VelocityTracker`

**`VelocityTracker`** 根据持续喂入的 [`MotionEvent`](motion-event.md) 采样计算手指滑动速度（常用于判断甩动方向和惯性速度）。使用完毕后请调用 `recycle()` 释放。

**继承关系**：没有父类。

## 构造函数

不能直接 `new`，通过 `VelocityTracker.obtain()` 获取实例。

## 静态方法

| 方法 | 说明 |
| --- | --- |
| `obtain()` | 获取一个新的 `VelocityTracker` 实例 |

## 实例方法

| 方法 | 说明 |
| --- | --- |
| `addMovement(event)` | 加入一条 [`MotionEvent`](motion-event.md) 触摸采样 |
| `computeCurrentVelocity(units, maxVelocity?)` | 计算当前速度；`units` 为时间基准（如 `1000` 表示像素/秒），`maxVelocity` 为上限 |
| `getXVelocity(id?)` | 获取水平速度（可选传入指针 `id`） |
| `getYVelocity(id?)` | 获取竖直速度（可选传入指针 `id`） |
| `recycle()` | 回收跟踪器，回收后再调用实例方法抛 `TypeError` |

## 示例

```js
const tracker = VelocityTracker.obtain();
view.addEventListener('touchmove', (e) => {
  tracker.addMovement(e);
  tracker.computeCurrentVelocity(1000);
  console.log(tracker.getXVelocity(), tracker.getYVelocity());
});
view.addEventListener('touchend', () => {
  tracker.recycle();
});
```

## 对应的 Android API

`android.view.VelocityTracker`。

## 参见

- [`MotionEvent`](motion-event.md)
- [响应触摸和手势](../guides/touch.md)
