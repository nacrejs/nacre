---
type: reference
native: android.app.Application
status: partial
---

# `Application`

**`Application`** 表示正在运行的这个 App。它唯一的实例是全局对象 **`application`**：运行时在 App 进程启动时创建它，进程活着它就一直在。

`application` 管整个 App 范围内的事：

- **页面的来去与前后台**：`activitycreate`、`activitydestroy`、`foreground`、`background` 事件，以及当前页面列表 `activities` 与 `isForeground`。
- **App 的信息**：包名 `packageName`、版本名 `versionName`、版本号 `versionCode`。
- **App 级能力入口**：`openURL()`、`openSettings()`、`checkSelfPermission()`，以及网络、存储、文件系统、定位、通知、剪贴板、生物识别、无障碍、原生模块等系统服务。
- **App 级事件**：`openurl`、`trimmemory`、`animatordurationscalechange`、`notificationclick`、`notificationclose`、`error`、`unhandledrejection`、`rejectionhandled`。

界面不在 `application` 上，在页面（[`Activity`](activity.md)）上。详见指南[处理页面和它的生命周期](../guides/activities.md)、[处理打开 App 的链接](../guides/open-links.md)和[统一处理错误](../guides/handle-errors.md)。

**继承关系**：[`EventTarget`](event-target.md) → `Application`

## 构造函数

不能用 `new` 创建。`new Application()` 抛 `TypeError`，请直接使用全局对象 `application`。

## 实例属性

| 属性 | 说明 |
| --- | --- |
| `activities` <small>只读</small> | 当前存在的 [`Activity`](activity.md) 只读数组 |
| `isForeground` <small>只读</small> | App 当前是否在前台（有页面处于可见状态时为 `true`） |
| `packageName` <small>只读</small> | 应用包名字符串（`applicationId`） |
| `versionName` <small>只读</small> | 给用户看的版本名，未设置时为 `null` |
| `versionCode` <small>只读</small> | 版本号整数 |
| `animatorDurationScale` <small>只读</small> | 系统全局动画时长缩放倍率 |
| `accessibilityManager` <small>只读</small> | [`AccessibilityManager`](accessibility-manager.md) 实例 |
| `biometricManager` <small>只读</small> | [`BiometricManager`](biometric-manager.md) 实例 |
| `clipboardManager` <small>只读</small> | [`ClipboardManager`](clipboard-manager.md) 实例 |
| `connectivityManager` <small>只读</small> | [`ConnectivityManager`](connectivity-manager.md) 实例 |
| `contentResolver` <small>只读</small> | [`ContentResolver`](content-resolver.md) 实例 |
| `fileSystem` <small>只读</small> | [`FileSystem`](file-system.md) 实例 |
| `keyStore` <small>只读</small> | [`KeyStore`](key-store.md) 实例 |
| `locationManager` <small>只读</small> | [`LocationManager`](location-manager.md) 实例 |
| `nativeModules` <small>只读</small> | [`NativeModules`](native-modules.md) 入口 |
| `notificationManager` <small>只读</small> | [`NotificationManager`](notification-manager.md) 实例 |
| `storage` <small>只读</small> | [`SharedPreferences`](shared-preferences.md) 本地存储实例 |

## 实例方法

还继承 [`EventTarget`](event-target.md) 的 `addEventListener()`、`removeEventListener()` 和 `dispatchEvent()`。

| 方法 | 说明 |
| --- | --- |
| `openURL(url)` | 将 `url` 交给系统打开（`Intent.ACTION_VIEW`），返回 `Promise<boolean>`；无处理应用或被拒绝时兑现为 `false`；缺少参数抛 `TypeError` |
| `openSettings()` | 打开系统的本应用详情设置页，返回 `Promise<boolean>` |
| `checkSelfPermission(permission)` | 检查是否已获得某权限，返回 `'granted'` 或 `'denied'`；缺少参数或传空字符串抛 `TypeError` |

## 事件

| 事件 | 事件类 | 什么时候派发 |
| --- | --- | --- |
| `activitycreate` | [`ActivityEvent`](activity-event.md) | 系统建好了一个页面，还没画第一帧；界面构建代码写在这里 |
| `activitydestroy` | [`ActivityEvent`](activity-event.md) | 系统要销毁一个页面；回调结束后从 `activities` 移除 |
| `foreground` | [`Event`](event.md) | App 从后台进入前台 |
| `background` | [`Event`](event.md) | App 从前台退入后台 |
| `openurl` | [`OpenURLEvent`](open-url-event.md) | 一条链接打开了本 App |
| `trimmemory` | [`TrimMemoryEvent`](trim-memory-event.md) | 系统要求 App 释放内存 |
| `animatordurationscalechange` | [`Event`](event.md) | 系统的动画时长缩放变化 |
| `notificationclick` | [`NotificationEvent`](notification-event.md) | 用户点击了本 App 的通知或通知按钮 |
| `notificationclose` | [`NotificationEvent`](notification-event.md) | 用户划掉了本 App 的通知 |
| `error` | [`ErrorEvent`](error-event.md) | 有未捕获的异常（`cancelable: true`，`preventDefault()` 可抑制默认日志） |
| `unhandledrejection` | [`PromiseRejectionEvent`](promise-rejection-event.md) | 有未处理的 `Promise` 拒绝（`cancelable: true`） |
| `rejectionhandled` | [`PromiseRejectionEvent`](promise-rejection-event.md) | 已触发 `unhandledrejection` 的 `Promise` 之后挂上了处理函数 |

## 示例

```js
console.log('package:', application.packageName, application.versionName, application.versionCode);

application.addEventListener('activitycreate', (e) => {
  const activity = e.activity;
  const label = new TextView(activity);
  label.text = 'Hello Nacre';
  label.setTextSize(0, Math.round(20 * activity.density));
  activity.setContentView(label);

  label.addEventListener('insetschange', (ev) => {
    const bars = ev.insets.getInsets(WindowInsetsType.systemBars());
    label.setPadding(bars.left, bars.top, bars.right, bars.bottom);
  });
});
```

## 对应的 Android API

`application` 聚合了 `android.app.Application`、`Application.ActivityLifecycleCallbacks`、`ComponentCallbacks2` 以及通过 `Context.getSystemService()` 获取的各项系统服务。

## 参见

- [`Activity`](activity.md)：页面窗口
- [`ActivityEvent`](activity-event.md)、[`OpenURLEvent`](open-url-event.md)、[`TrimMemoryEvent`](trim-memory-event.md)
- [处理页面和它的生命周期](../guides/activities.md)
- [处理打开 App 的链接](../guides/open-links.md)
- [统一处理错误](../guides/handle-errors.md)
