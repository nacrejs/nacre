---
type: reference
native: "android.view.ViewConfiguration#getDoubleTapTimeout"
---

# `ViewConfiguration.doubleTapTimeout` 静态属性

**`ViewConfiguration.doubleTapTimeout`** 静态属性是两下点击之间最多隔多久，还算双击，单位是毫秒。

## 值

一个正整数，单位是毫秒。

- 可读：是。每次读都问系统。
- 可写：否。给它赋值抛 `TypeError`。
- 不需要页面，什么时候都能读。
- 轻点一下之后，过了这个时间还没有第二下，[`GestureDetector`](../gesture-detector.md) 派发 [`singletapconfirmed`](../gesture-detector/singletapconfirmed-event.md)。
- 在 Pixel 6（Android 17）上是 `300`。

## 示例

```js
console.log(ViewConfiguration.doubleTapTimeout);
```

**结果**：在 Pixel 6（Android 17）上输出 `300`。

## 对应的 Android API

`ViewConfiguration.getDoubleTapTimeout()`，合成了只读的静态属性。

## 参见

- [`ViewConfiguration`](../view-configuration.md)
- [`doubleTapSlop`](doubletapslop.md)：两下最多相距多远
- [`GestureDetector`：`singletapconfirmed` 事件](../gesture-detector/singletapconfirmed-event.md)
- [响应触摸和手势](../../guides/touch.md#用系统的阈值)
