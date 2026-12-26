---
type: reference
native: "android.provider.Settings#ACTION_APPLICATION_DETAILS_SETTINGS"
---

# `Application`：`openSettings()` 方法

**`openSettings()`** 方法打开系统里本应用的「应用信息 / 权限与通知设置」详情页。

## 语法

```
openSettings()
```

### 参数

无。

### 返回值

`Promise<boolean>`：成功调起系统应用设置页兑现为 `true`；若系统无法打开，兑现为 `false`（不拒绝）。

## 说明

- 使用 `Application` 上下文加上 `FLAG_ACTIVITY_NEW_TASK` 启动，即使当前没有页面也可以调用。
- 跳转到设置页后，本 App 的页面会进入后台（依次收到 `pause`、`stop` 与 [`background`](background-event.md)）。

## 示例

```js
const opened = await application.openSettings();
console.log(opened);
```

## 对应的 Android API

`Intent(Settings.ACTION_APPLICATION_DETAILS_SETTINGS, Uri.fromParts("package", packageName, null))`。
