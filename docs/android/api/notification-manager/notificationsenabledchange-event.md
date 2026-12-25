---
type: reference
native: "android.app.NotificationManager#ACTION_APP_BLOCK_STATE_CHANGED"
---

# `NotificationManager`：`notificationsenabledchange` 事件

**`notificationsenabledchange`** 事件在用户关掉或者打开了本 App 的通知时派发，也就是 [`areNotificationsEnabled`](arenotificationsenabled.md) 变了的时候。

## 语法

```
application.notificationManager.addEventListener('notificationsenabledchange', (event) => { })
```

## 事件对象

[`Event`](../event.md)。`target` 是 `application.notificationManager`，不能取消，不带别的数据。新的值读 `areNotificationsEnabled`。

## 什么时候派发

- 用户在系统设置里，把本 App 的通知整个关掉或者打开。
- 在稍后派发，不在用户改的那一刻。
- 只在 App 的进程开着、有这个事件的监听器时派发。进程不在时用户改了，事后不补发。
- 用户关掉或者打开的只是某一个渠道时，不派发这个事件，派发 [`channelblockchange`](channelblockchange-event.md)。
- `removeEventListener` 之后不再收到。

用户改设置时 App 多半在后台，回来时页面会派发 `resume`。在 `resume` 里也读一次 `areNotificationsEnabled`，就不会漏掉。

## 示例

```js
const manager = application.notificationManager;
manager.addEventListener('notificationsenabledchange', () => {
  console.log('通知', manager.areNotificationsEnabled ? '打开了' : '关掉了');
});
```

**效果**：用户在系统设置里关掉本 App 的通知，控制台输出 `通知 关掉了`。

## 对应的 Android API

系统广播 `NotificationManager.ACTION_APP_BLOCK_STATE_CHANGED`。JS 里第一次加这个事件的监听器时，运行时才注册接收这个广播。

## 参见

- [`areNotificationsEnabled`](arenotificationsenabled.md)
- [`channelblockchange`](channelblockchange-event.md)：一个渠道被关掉或者打开
