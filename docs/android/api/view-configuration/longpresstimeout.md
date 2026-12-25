---
type: reference
native: "android.view.ViewConfiguration#getLongPressTimeout"
---

# `ViewConfiguration.longPressTimeout` 静态属性

**`ViewConfiguration.longPressTimeout`** 静态属性是手指按住多久算长按，单位是毫秒。

## 值

一个正整数，单位是毫秒。

- 可读：是。每次读都问系统。
- 可写：否。给它赋值抛 `TypeError`。
- 不需要页面，什么时候都能读。
- 比 [`ViewConfiguration.tapTimeout`](taptimeout.md) 长。
- 用户可以在系统的无障碍设置里改这个时间。每次读都问系统，所以改了之后再读就是新的值；改了时没有事件，用的时候再读。
- 在 Pixel 6（Android 17）上是 `400`。

## 示例

```js
console.log(ViewConfiguration.longPressTimeout);
```

**结果**：在 Pixel 6（Android 17）上输出 `400`。

## 对应的 Android API

`ViewConfiguration.getLongPressTimeout()`，合成了只读的静态属性。

## 参见

- [`ViewConfiguration`](../view-configuration.md)
- [`ViewConfiguration.tapTimeout`](taptimeout.md)
- [`View`：`longclick` 事件](../view/longclick-event.md)
- [`GestureDetector`：`longpress` 事件](../gesture-detector/longpress-event.md)
- [响应触摸和手势](../../guides/touch.md#用系统的阈值)
