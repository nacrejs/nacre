---
type: reference
native: "android.app.Application.ActivityLifecycleCallbacks#onActivityStopped"
---

# `Application`：`background` 事件

**`background`** 事件在 App 从前台退入后台（最后一个可见页面停止）时派发。

## 语法

```
application.addEventListener('background', (event) => { })
```

## 事件对象

[`Event`](../event.md)。`target` 是 `application`，不可取消，不带其他字段。

## 什么时候派发

- 最后一个处于 `start` 状态的页面触发 `stop`（或者不经过 `stop` 直接销毁）且不是因为配置变更重建时。
- 配置变更（屏幕旋转、深浅色切换等）导致单个页面重建时，不会误触发 `background`。
- 变化后在下一轮事件循环派发。

## 参见

- [`isForeground`](isforeground.md)
- [`foreground`](foreground-event.md)
