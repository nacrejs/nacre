---
type: reference
native: "android.app.Application.ActivityLifecycleCallbacks"
---

# `Application`：`isForeground` 属性

**`isForeground`** 只读属性表示 App 当前是否有页面处于前台（已 `start` 且未 `stop`）。

## 值

布尔值。

- 可读：是。
- 可写：否。
- 配置变更（转屏、切深色模式等）引起的页面重建期间保持 `true`。
- 变化时派发 [`foreground`](foreground-event.md) 和 [`background`](background-event.md) 事件。

## 参见

- [`foreground`](foreground-event.md) / [`background`](background-event.md)
