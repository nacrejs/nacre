---
type: reference
native: UNNotificationSettings.notificationCenterSetting
---

# `UNNotificationSettings`：`notificationCenterSetting` 属性

**`notificationCenterSetting`** 属性表示留在通知中心里这一项现在开没开。

## 值

字符串，三态之一（见[三态](../un-notification-settings.md#三态)）：`'enabled'`（开着）、`'disabled'`（关着）、`'notSupported'`（这个 App 没有这一项：没申请过，或者设备不支持）。

- 只读。给它赋值抛 `TypeError`：`notificationCenterSetting is read-only`。
- 这是取设置那一刻的快照。用户之后在系统的「设置」里改了，这个值不会变；改设置时也没有事件，回到 App 时（`application` 的 `active` 事件）再调一次 `getNotificationSettings()`。
- 在真机（iPhone 14，iOS 27.2.1）已授权后实测读到 `'enabled'`；未授权时或在系统设置里关闭后的取值**未在真机验证**。

## 示例

```js
const center = UNUserNotificationCenter.currentNotificationCenter();
const settings = await center.getNotificationSettings();
console.log(settings.notificationCenterSetting === 'enabled' ? '开着' : '没开');
```

**效果**：这一项开着时输出 `开着`，否则输出 `没开`（已在真机 iPhone 14，iOS 27.2.1 授权后实测为 `'enabled'`，输出 `开着`；其他取值及系统设置切换效果**未在真机验证**）。

## 对应的 iOS API

`UNNotificationSettings.notificationCenterSetting`。`UNNotificationSettingEnabled` 写成 `'enabled'`，其余同理。

## 参见

- [`getNotificationSettings()`](../un-user-notification-center/getnotificationsettings.md)：取设置
- 这个类属于 `@nacrejs/user-notifications` 包，装法见[要先安装](../un-user-notification-center.md#要先安装)
