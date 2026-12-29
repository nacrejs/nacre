---
type: reference
native: "android.app.NotificationManager#cancelAll"
---

# `NotificationManager`：`cancelAll()` 方法

**`cancelAll()`** 方法取消本 App 的全部通知：它们都从通知栏里消失。别的 App 的通知不受影响。

## 语法

```
cancelAll()
```

### 参数

无。

### 返回值

无（`undefined`）。

- 通知是系统稍后去掉的：返回时 [`activeNotifications`](activenotifications.md) 里可能还有，等一会儿就空了。在 Pixel 6（Android 17）上验证过。
- 不派发 [`notificationclose`](../notification-manager.md)。在 Pixel 6（Android 17）上验证过。
- 渠道不受影响，还在。

### 异常

无。

## 示例

### 用户退出登录时清掉全部通知

```js
const manager = application.notificationManager;
function signOut() {
  manager.cancelAll();
  console.log('通知都清掉了');
}
signOut();
```

**效果**：本 App 的通知都从通知栏里消失，控制台输出 `通知都清掉了`。

## 对应的 Android API

`NotificationManager.cancelAll()`。

## 参见

- [`cancel()`](cancel.md)：取消一条
- [`activeNotifications`](activenotifications.md)
