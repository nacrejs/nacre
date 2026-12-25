---
type: reference
native: "android.view.ViewConfiguration#getScaledMaximumFlingVelocity"
---

# `ViewConfiguration`：`maximumFlingVelocity` 属性

**`maximumFlingVelocity`** 只读属性是快速滑动的速度最大多少，单位是 dp/秒。

## 值

一个数，单位是 [dp/秒](../units.md#速度dp-每秒)。

- 可读：是。
- 可写：否。给它赋值抛 `TypeError`。
- 它是 [`activity.viewConfiguration`](../activity/viewconfiguration.md) 读出的一份快照里的值，读出来之后不变。页面销毁后再读 `activity.viewConfiguration`，得到的是销毁那一刻的值。
- 自己用 [`VelocityTracker`](../velocity-tracker.md) 算速度时，把它传给 [`getVelocity()`](../velocity-tracker/getvelocity.md) 的 `maxVelocity`，读到的速度就不会超过系统的上限。
- 在 Pixel 6（Android 17）上是 `8000`。

## 示例

```js
application.addEventListener('activitycreate', (e) => {
  const panel = new TextView();
  panel.text = '滑动';
  e.activity.contentView = panel;
  const tracker = new VelocityTracker();
  panel.addEventListener('touchstart', (t) => tracker.addMovement(t));
  panel.addEventListener('touchmove', (t) => tracker.addMovement(t));
  panel.addEventListener('touchend', (t) => {
    tracker.addMovement(t);
    const v = tracker.getVelocity({ maxVelocity: e.activity.viewConfiguration.maximumFlingVelocity });
    if (v !== null) console.log(v.x.toFixed(0), v.y.toFixed(0));
  });
});
```

**效果**：在 `panel` 上滑动后松手，控制台输出松手时的速度，单位 dp/秒，每个方向都不超过 `maximumFlingVelocity`。

## 对应的 Android API

`ViewConfiguration.get(context).getScaledMaximumFlingVelocity()`。Java 返回像素每秒，这里换成了 dp/秒。

## 参见

- [`ViewConfiguration`](../view-configuration.md)
- [`minimumFlingVelocity`](minimumflingvelocity.md)
- [`VelocityTracker`：`getVelocity()`](../velocity-tracker/getvelocity.md)
- [响应触摸和手势](../../guides/touch.md#用系统的阈值)
