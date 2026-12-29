# 接入远程推送（FCM）

这一篇讲怎么用 `@nacrejs/android-push` 在 Android 上接入 Firebase Cloud Messaging（FCM）远程推送：准备并放置 `google-services.json`，在需要时初始化并获取设备 token，接收推送消息、响应点击打开以及订阅主题。

- 需要 Google Play 服务与 Firebase 项目；不包含国内厂商推送通道。
- 发通知弹窗所需的权限和渠道不重复封装，仍用核心的 [`requestPermissions()`](../api/activity.md) 和 [`NotificationManager`](../api/notification-manager.md)，见[发通知](notifications.md)。

## 安装和准备配置

安装能力包：

```sh
npm install -D https://github.com/nacrejs/nacre/releases/download/v0.2.0/nacrejs-android-push-0.2.0.tgz
```

在 Firebase Console 的 Android 应用设置页面填写和 `nacre.config.json` 中 `applicationId` 一致的包名，下载 `google-services.json`，原样放到项目根目录的 `assets/google-services.json`。执行 `nacre generate` 时会自动把它带进安装包（`assets/app/google-services.json`）。

模块默认关闭 Firebase Messaging 自动初始化（`firebase_messaging_auto_init_enabled` 为 `false`）：在 JS 主动调用本模块方法（或后台已被系统 FCM 唤醒）之前，不会提前初始化 Firebase。

## 获取和注销 token

```js
import { getToken, deleteToken, onToken } from '@nacrejs/android-push';

const offToken = onToken((token) => {
  // token 首次生成或轮换时上报给服务器
  console.log('FCM token changed:', token);
});

const token = await getToken();
```

需要清除当前设备的推送令牌时调用 `deleteToken()`：

```js
await deleteToken();
```

## 控制自动初始化

默认关闭自动初始化。需要在用户同意隐私政策后允许 FCM 自动初始化（或重新关闭）时：

```js
import { getAutoInitEnabled, setAutoInitEnabled } from '@nacrejs/android-push';

if (!getAutoInitEnabled()) {
  setAutoInitEnabled(true);
}
```

## 接收消息和点击打开

在 `main.js` 顶层注册消息与通知点击监听器，并在 `activitycreate` 里检查是否是由点击系统通知栏 FCM 消息冷启动的：

```js
import {
  getInitialNotification,
  onMessage,
  onNotificationOpen,
} from '@nacrejs/android-push';

onMessage((message) => {
  // App 在前台时收到消息，或后台收到纯 data 消息唤醒进程时到达
  console.log(message.messageId, message.data, message.notification);
});

onNotificationOpen((tap) => {
  // App 存活时点击系统通知栏 FCM 消息回到页面
  console.log('tapped:', tap.messageId, tap.data);
});

application.addEventListener('activitycreate', () => {
  const initial = getInitialNotification();
  if (initial !== null) {
    console.log('launched from push:', initial.messageId, initial.data);
  }
}, { once: true });
```

`getInitialNotification()` 只返回一次有效结果，读取后即消费，再次调用返回 `null`。

## 订阅和退订主题

主题名须符合 Firebase 规范（`[a-zA-Z0-9-_.~%]{1,900}`）：

```js
import { subscribeToTopic, unsubscribeFromTopic } from '@nacrejs/android-push';

await subscribeToTopic('market-alerts');
await unsubscribeFromTopic('market-alerts');
```

## 参见

- [发通知](notifications.md)：建通知渠道、申请 `POST_NOTIFICATIONS` 权限与展示本地通知
- [配置 App](project-config.md)：设置 `applicationId` 与 `permissions`
