---
type: reference
native: "android.view.WindowInsetsAnimation#getInterpolatedFraction"
---

# `WindowInsetsAnimation`：`interpolatedFraction` 属性

**`interpolatedFraction`** 只读属性是这一次动画按系统的速度曲线走了多少，从 0 到 1。键盘弹出时，边衬这一帧在上下界之间的位置就是按它算的。

## 值

0 到 1 之间的数，没有单位。

- 可读：是。
- 可写：否。给它赋值抛 `TypeError`。
- 每个事件派发之前更新成那一刻的值。拿着动画对象在别处读，读到的是最近一次事件时的值。
- 在 Pixel 6（Android 17，Gboard）上，键盘弹出时 `prepare`、`start` 时是 0，之后每一帧不减。
- 键盘弹出时，每一帧的 `ime.bottom` 等于 `lowerBound.bottom + (upperBound.bottom − lowerBound.bottom) × interpolatedFraction`，差不到 1 dp：系统按整像素取整。要这一帧的边衬，直接读事件的 `windowInsets`。

## 示例

```js
application.addEventListener('activitycreate', (e) => {
  const activity = e.activity;
  activity.addEventListener('windowinsetsanimationprogress', (ev) => {
    const insets = ev.windowInsets;
    if (insets === null) return;
    for (const animation of ev.animations) {
      console.log(animation.interpolatedFraction.toFixed(2), insets.ime.bottom.toFixed(1));
    }
  });
});
```

**结果**：在 Pixel 6（Gboard）上点输入框弹出键盘，每一帧输出两个数：第一个从 0 增大到 1，第二个从 0 增大到 346.3，大约是第一个乘 346.29。

## 对应的 Android API

`WindowInsetsAnimation.getInterpolatedFraction()`。

## 参见

- [`fraction`](fraction.md)：按时间走了多少
- [`lowerBound`](lowerbound.md)、[`upperBound`](upperbound.md)
