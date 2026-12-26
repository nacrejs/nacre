---
type: reference
native: "android.app.Application.ActivityLifecycleCallbacks#onActivityStarted"
---

# `Application`：`foreground` 事件

**`foreground`** 事件在 App 从后台进入前台（可见页面数量从 0 变成 1）时派发。

## 语法

```
application.addEventListener('foreground', (event) => { })
```

## 事件对象

[`Event`](../event.md)。`target` 是 `application`，不可取消，不带其他字段。

## 什么时候派发

- App 首个页面进入 `start` 时；或所有页面都在后台之后，再次有页面进入 `start` 时。
- 页面已经在前台时打开第二个页面，不重复派发。
- 配置变更（屏幕旋转、深浅色切换等）导致单个页面重建时，不触发 `background` / `foreground`。
- 变化后在下一轮事件循环派发。

## 参见

- [`isForeground`](isforeground.md)
- [`background`](background-event.md)
