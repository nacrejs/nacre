---
type: reference
native: "android.view.ViewConfiguration#getScaledMinimumFlingVelocity"
---

# `ViewConfiguration`：`minimumFlingVelocity` 属性

**`minimumFlingVelocity`** 只读属性是松手时手指至少多快，才算快速滑动（fling），单位是 dp/秒。

## 值

一个数，单位是 [dp/秒](../units.md#速度dp-每秒)。

- 可读：是。
- 可写：否。给它赋值抛 `TypeError`。
- 它是 [`activity.viewConfiguration`](../activity/viewconfiguration.md) 读出的一份快照里的值，读出来之后不变。页面销毁后再读 `activity.viewConfiguration`，得到的是销毁那一刻的值。
- [`GestureDetector`](../gesture-detector.md) 按它判断松手时算不算 [`fling`](../gesture-detector/fling-event.md)。
- 系统按整数像素保存它，换算成 dp 后可能带小数。
- 在 Pixel 6（Android 17）上约是 `49.9`。

## 示例

```js
application.addEventListener('activitycreate', (e) => {
  const list = new TextView();
  list.text = '快速滑动';
  e.activity.contentView = list;
  const tracker = new VelocityTracker();
  list.addEventListener('touchstart', (t) => tracker.addMovement(t));
  list.addEventListener('touchmove', (t) => tracker.addMovement(t));
  list.addEventListener('touchend', (t) => {
    tracker.addMovement(t);
    const v = tracker.getVelocity();
    if (v === null) return;
    const speed = Math.max(Math.abs(v.x), Math.abs(v.y));
    console.log(speed > e.activity.viewConfiguration.minimumFlingVelocity ? '甩出去了' : '只是松手');
  });
});
```

**效果**：在 `list` 上拖动后停住再松手，输出 `只是松手`；快速划过再松手，输出 `甩出去了`。

## 对应的 Android API

`ViewConfiguration.get(context).getScaledMinimumFlingVelocity()`。Java 返回像素每秒，这里换成了 dp/秒。

## 参见

- [`ViewConfiguration`](../view-configuration.md)
- [`maximumFlingVelocity`](maximumflingvelocity.md)
- [`VelocityTracker`](../velocity-tracker.md)
- [响应触摸和手势](../../guides/touch.md#用系统的阈值)
