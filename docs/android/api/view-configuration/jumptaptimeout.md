---
type: reference
native: "android.view.ViewConfiguration#getJumpTapTimeout"
---

# `ViewConfiguration.jumpTapTimeout` 静态属性

**`ViewConfiguration.jumpTapTimeout`** 静态属性是判断一次触摸是不是跳点（jump tap）要等的时间，单位是毫秒。

## 值

一个正整数，单位是毫秒。

- 可读：是。每次读都问系统。
- 可写：否。给它赋值抛 `TypeError`。
- 不需要页面，什么时候都能读。
- 在 Pixel 6（Android 17）上是 `500`。

## 示例

```js
console.log(ViewConfiguration.jumpTapTimeout);
```

**结果**：在 Pixel 6（Android 17）上输出 `500`。

## 对应的 Android API

`ViewConfiguration.getJumpTapTimeout()`，合成了只读的静态属性。

## 参见

- [`ViewConfiguration`](../view-configuration.md)
- [响应触摸和手势](../../guides/touch.md#用系统的阈值)
