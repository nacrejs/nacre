---
type: reference
native: "android.view.ViewConfiguration#getTapTimeout"
---

# `ViewConfiguration.tapTimeout` 静态属性

**`ViewConfiguration.tapTimeout`** 静态属性是手指按着超过多久，就不算轻点、算按住，单位是毫秒。

## 值

一个正整数，单位是毫秒。

- 可读：是。每次读都问系统。
- 可写：否。给它赋值抛 `TypeError`。
- 不需要页面，什么时候都能读。
- [`GestureDetector`](../gesture-detector.md) 的 [`showpress`](../gesture-detector/showpress-event.md) 事件在手指按着不动超过这个时间后派发。
- 在 Pixel 6（Android 17）上是 `100`。

## 示例

```js
console.log(ViewConfiguration.tapTimeout);
```

**结果**：在 Pixel 6（Android 17）上输出 `100`。

## 对应的 Android API

`ViewConfiguration.getTapTimeout()`，合成了只读的静态属性。

## 参见

- [`ViewConfiguration`](../view-configuration.md)
- [`ViewConfiguration.longPressTimeout`](longpresstimeout.md)
- [`GestureDetector`：`showpress` 事件](../gesture-detector/showpress-event.md)
- [响应触摸和手势](../../guides/touch.md#用系统的阈值)
