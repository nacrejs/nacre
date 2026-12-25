---
type: reference
native: "android.view.ViewConfiguration#getPressedStateDuration"
---

# `ViewConfiguration.pressedStateDuration` 静态属性

**`ViewConfiguration.pressedStateDuration`** 静态属性是轻点之后，按下态显示多久，单位是毫秒。

## 值

一个正整数，单位是毫秒。

- 可读：是。每次读都问系统。
- 可写：否。给它赋值抛 `TypeError`。
- 不需要页面，什么时候都能读。
- 在 Pixel 6（Android 17）上是 `64`。

## 示例

```js
console.log(ViewConfiguration.pressedStateDuration);
```

**结果**：在 Pixel 6（Android 17）上输出 `64`。

## 对应的 Android API

`ViewConfiguration.getPressedStateDuration()`，合成了只读的静态属性。

## 参见

- [`ViewConfiguration`](../view-configuration.md)
- [`View`：`isPressed`](../view/ispressed.md)
- [响应触摸和手势](../../guides/touch.md#用系统的阈值)
