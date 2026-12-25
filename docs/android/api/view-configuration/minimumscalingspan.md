---
type: reference
native: "android.view.ViewConfiguration#getScaledMinimumScalingSpan"
---

# `ViewConfiguration`：`minimumScalingSpan` 属性

**`minimumScalingSpan`** 只读属性是两根手指至少相距多远，才算在缩放，单位是 dp。

## 值

一个数，单位是 [dp](../units.md)。

- 可读：是。
- 可写：否。给它赋值抛 `TypeError`。
- 它是 [`activity.viewConfiguration`](../activity/viewconfiguration.md) 读出的一份快照里的值，读出来之后不变。页面销毁后再读 `activity.viewConfiguration`，得到的是销毁那一刻的值。
- 系统按整数像素保存它，换算成 dp 后可能带小数。
- 在 Pixel 6（Android 17）上约是 `165.7`。

## 示例

```js
application.addEventListener('activitycreate', (e) => {
  console.log(e.activity.viewConfiguration.minimumScalingSpan.toFixed(1));
});
```

**结果**：在 Pixel 6（Android 17）上输出 `165.7`。

## 对应的 Android API

`ViewConfiguration.get(context).getScaledMinimumScalingSpan()`。Java 返回像素，这里换成了 dp。

## 参见

- [`ViewConfiguration`](../view-configuration.md)
- [`ScaleGestureDetector`](../scale-gesture-detector.md)
- [`ScaleGestureEvent`：`currentSpan`](../scale-gesture-event/currentspan.md)
- [响应触摸和手势](../../guides/touch.md#用系统的阈值)
