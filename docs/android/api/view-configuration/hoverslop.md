---
type: reference
native: "android.view.ViewConfiguration#getScaledHoverSlop"
---

# `ViewConfiguration`：`hoverSlop` 属性

**`hoverSlop`** 只读属性是悬停的指针移动多远才算移动，单位是 dp。悬停是手写笔或鼠标指针在屏幕上方移动、没有碰到屏幕。

## 值

一个数，单位是 [dp](../units.md)。

- 可读：是。
- 可写：否。给它赋值抛 `TypeError`。
- 它是 [`activity.viewConfiguration`](../activity/viewconfiguration.md) 读出的一份快照里的值，读出来之后不变。页面销毁后再读 `activity.viewConfiguration`，得到的是销毁那一刻的值。
- 不小于 `0`。
- 系统按整数像素保存它，换算成 dp 后可能带小数。
- 在 Pixel 6（Android 17）上约是 `4.19`。

## 示例

```js
application.addEventListener('activitycreate', (e) => {
  console.log(e.activity.viewConfiguration.hoverSlop.toFixed(2));
});
```

**结果**：在 Pixel 6（Android 17）上输出 `4.19`。

## 对应的 Android API

`ViewConfiguration.get(context).getScaledHoverSlop()`。Java 返回像素，这里换成了 dp。

## 参见

- [`ViewConfiguration`](../view-configuration.md)
- [响应触摸和手势](../../guides/touch.md#用系统的阈值)
