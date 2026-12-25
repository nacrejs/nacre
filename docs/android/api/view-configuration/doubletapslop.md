---
type: reference
native: "android.view.ViewConfiguration#getScaledDoubleTapSlop"
---

# `ViewConfiguration`：`doubleTapSlop` 属性

**`doubleTapSlop`** 只读属性是两下点击按下的位置最多相距多远，还算双击，单位是 dp。

## 值

一个数，单位是 [dp](../units.md)。

- 可读：是。
- 可写：否。给它赋值抛 `TypeError`。
- 它是 [`activity.viewConfiguration`](../activity/viewconfiguration.md) 读出的一份快照里的值，读出来之后不变。页面销毁后再读 `activity.viewConfiguration`，得到的是销毁那一刻的值。
- 系统按整数像素保存它，换算成 dp 后可能带小数。
- 在 Pixel 6（Android 17）上约是 `100.19`。

## 示例

```js
application.addEventListener('activitycreate', (e) => {
  console.log(e.activity.viewConfiguration.doubleTapSlop.toFixed(2));
});
```

**结果**：在 Pixel 6（Android 17）上输出 `100.19`。

## 对应的 Android API

`ViewConfiguration.get(context).getScaledDoubleTapSlop()`。Java 返回像素，这里换成了 dp。

## 参见

- [`ViewConfiguration`](../view-configuration.md)
- [`ViewConfiguration.doubleTapTimeout`](doubletaptimeout.md)：两下之间最多隔多久
- [`GestureDetector`：`doubletap` 事件](../gesture-detector/doubletap-event.md)
- [响应触摸和手势](../../guides/touch.md#用系统的阈值)
