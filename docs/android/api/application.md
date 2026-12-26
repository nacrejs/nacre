---
type: reference
native: android.app.Application
status: partial
---

# `Application`

**`Application`** 表示正在运行的这个 App。它唯一的实例是全局对象 **`application`**：运行时在 App 的进程启动时创建它，进程活着它就一直在。脚本的任何位置都可以直接使用，不需要创建，也不能再创建一个。

`application` 管整个 App 范围内的事：

- **页面的来去**：系统建好一个页面、要销毁一个页面时派发事件，`activities` 是现在有的页面。
- **App 的信息**：包名、版本名、版本号。
- **App 级的事件**：被一条链接打开、系统要 App 释放内存、有没被捕获的异常。
- **App 级的能力**：让系统打开一个网址，以及本地存储、文件、无障碍服务、原生模块的入口。

界面不在 `application` 上，在页面（[`Activity`](activity.md)）上。页面是系统为 App 创建的窗口，JS 不能自己创建。系统建好一个页面后，`application` 上派发 [`activitycreate`](application/activitycreate-event.md)，建界面的代码写在这个事件的回调里。进程和页面各活多久，见[运行时怎么工作](how-it-works.md#页面会来也会走)。

App 级的成员不经过页面：一个页面都没有时，读 App 的信息、调 `openURL()`、收 `trimmemory` 都照常。

**继承关系**：[`EventTarget`](event-target.md) → `Application`

怎么在页面来了时建界面、处理前后台和内存告警，见指南[处理页面和它的生命周期](../guides/activities.md)；怎么处理打开 App 的链接，见[处理打开 App 的链接](../guides/open-links.md)；怎么统一处理错误，见[统一处理错误](../guides/handle-errors.md)。

## 构造函数

不能用 `new` 创建。`new Application()` 抛 `TypeError: Illegal constructor: Application is a singleton; use application`。直接用全局的 `application`。

## 实例属性

页面：

| 属性 | 说明 |
| --- | --- |
| [`activities`](application/activities.md) <small>只读</small> | 现在有的页面 |
| [`isForeground`](application/isforeground.md) <small>只读</small> | App 当前是否在前台 |

App 的信息。这三个属性在 App 运行期间不变，所以没有变化事件：

| 属性 | 说明 |
| --- | --- |
| [`packageName`](application/packagename.md) <small>只读</small> | 包名 |
| [`versionName`](application/versionname.md) <small>只读</small> | 给用户看的版本名 |
| [`versionCode`](application/versioncode.md) <small>只读</small> | 版本号，一个整数 |

系统的设置：

| 属性 | 说明 |
| --- | --- |
| [`animatorDurationScale`](application/animatordurationscale.md) <small>只读</small> | 系统的动画时长缩放 |

各种能力的入口。每次读到的都是同一个对象：

| 属性 | 说明 |
| --- | --- |
| [`storage`](application/storage.md) <small>只读</small> | 本地存储 |
| [`keyStore`](application/keystore.md) <small>只读</small> | 硬件密钥库（`AndroidKeyStore`） |
| [`fileSystem`](application/filesystem.md) <small>只读</small> | 读写文件 |
| [`accessibilityManager`](application/accessibilitymanager.md) <small>只读</small> | 读屏等无障碍服务开没开 |
| [`clipboardManager`](application/clipboardmanager.md) <small>只读</small> | 系统剪贴板 |
| [`contentResolver`](application/contentresolver.md) <small>只读</small> | 按 `content://` 这类地址读写内容：键盘发来的图片、选回来的照片、存进相册的图 |
| [`biometricManager`](application/biometricmanager.md) <small>只读</small> | 生物识别：能不能用指纹、人脸、锁屏密码验证 |
| [`locationManager`](application/locationmanager.md) <small>只读</small> | 定位 |
| [`notificationManager`](application/notificationmanager.md) <small>只读</small> | 本地通知 |
| [`connectivityManager`](application/connectivitymanager.md) <small>只读</small> | 网络连接状态与能力 |
| [`nativeModules`](application/nativemodules.md) <small>只读</small> | App 自己的和第三方的原生模块 |

## 实例方法

还继承 [`EventTarget`](event-target.md) 的 [`addEventListener()`](event-target/addeventlistener.md)、[`removeEventListener()`](event-target/removeeventlistener.md)、[`dispatchEvent()`](event-target/dispatchevent.md)。

| 方法 | 说明 |
| --- | --- |
| [`openURL()`](application/openurl.md) | 把一个网址交给系统打开 |
| [`openSettings()`](application/opensettings.md) | 打开系统的本应用详情设置页 |
| [`checkSelfPermission()`](application/checkselfpermission.md) | App 现在有没有某个权限 |

## 事件

事件名全部小写，没有分隔符。

页面：

| 事件 | 什么时候派发 |
| --- | --- |
| [`activitycreate`](application/activitycreate-event.md) | 系统建好了一个页面，还没画第一帧。界面代码写在这里 |
| [`activitydestroy`](application/activitydestroy-event.md) | 系统要销毁一个页面 |
| [`foreground`](application/foreground-event.md) | App 从后台进入前台（首个页面可见） |
| [`background`](application/background-event.md) | App 从前台退入后台（最后一个页面不可见，排除配置变更重建） |

系统通知：

| 事件 | 什么时候派发 |
| --- | --- |
| [`openurl`](application/openurl-event.md) | 一条链接打开了本 App |
| [`trimmemory`](application/trimmemory-event.md) | 系统要 App 释放内存 |
| [`animatordurationscalechange`](application/animatordurationscalechange-event.md) | 用户改了系统的动画时长缩放 |
| [`notificationclick`](application/notificationclick-event.md) | 用户点了本 App 的一条通知或者通知上的按钮，打开了 App |
| [`notificationclose`](application/notificationclose-event.md) | 用户划掉了本 App 的一条通知 |

错误：

| 事件 | 什么时候派发 |
| --- | --- |
| [`error`](application/error-event.md) | 有没被捕获的异常 |
| [`unhandledrejection`](application/unhandledrejection-event.md) | 有被拒绝、却没有挂处理函数的 `Promise` |
| [`rejectionhandled`](application/rejectionhandled-event.md) | 派发过 `unhandledrejection` 的 `Promise` 后来挂上了处理函数 |

页面自己的事（前后台、返回键、配置变化、窗口边衬）在页面上派发，见 [`Activity`](activity.md#事件)。

`application` 也可以监听和派发自己定义的事件，事件名可以是任意字符串，只要不和上面的相同。

## 页面从哪里来

拿到页面有两个途径：

| 途径 | 什么时候有值 |
| --- | --- |
| `activitycreate` 事件的 `e.activity` | 事件派发时 |
| `application.activities` | `activitycreate` 派发时就已经包含这个页面。`main.js` 顶层执行时是空数组 |

所以界面代码的入口固定是 `activitycreate`。进程启动后，运行时先把整个 `main.js` 执行完，系统随后才创建第一个页面。页面要销毁时派发 `activitydestroy`，派发完之后它从 `application.activities` 里拿掉。

`application` 和页面的分工：

| | 管什么 |
| --- | --- |
| `application` | 整个 App：页面的来去、App 的信息、被链接打开、内存告警、错误 |
| 页面 | 一个窗口：它的内容、前后台、返回键、配置、窗口边衬 |

## 事件什么时候派发、能不能取消

| 事件 | 什么时候执行回调 | `cancelable` |
| --- | --- | --- |
| `activitycreate`、`activitydestroy` | 当场：系统建好、要销毁页面的那一刻 | `false` |
| `openurl`、`trimmemory` 等系统通知 | 事情发生之后稍晚一点，系统那边的处理已经结束 | `false` |
| `error`、`unhandledrejection` | 异常抛出、拒绝没人处理之后 | `true`：`preventDefault()` 阻止运行时输出默认的错误日志 |
| `rejectionhandled` | 挂上处理函数的那段代码和它后面的微任务执行完之后 | `false` |

不能取消的事件上调 `preventDefault()` 没有效果，也不报错。运行时派发的这些事件，`target` 都是 `application`。

## 没处理的异常不会让 App 退出

JS 里抛出的异常没有被 `try` / `catch` 接住时，App 不会退出。抛出异常的那一段代码停止执行，其余部分照常运行：监听器还在，定时器照常触发，界面可以继续操作。

| 异常出现在 | 运行时怎么处理 |
| --- | --- |
| `main.js` 顶层、定时器的回调、事件监听器的回调（包括 `activitycreate` 的回调、点击的回调） | 在 `application` 上派发 [`error`](application/error-event.md)。没有监听器取消时，控制台输出以 `Uncaught` 开头的错误日志 |
| `Promise` 被拒绝，并且没有挂处理函数。`async` 函数里抛出的异常属于这一种 | 在 `application` 上派发 [`unhandledrejection`](application/unhandledrejection-event.md)。没有监听器取消时，控制台输出以 `Uncaught (in promise)` 开头的错误日志 |

- 事件监听器抛出异常时，同一个事件的其余监听器照常执行，调 `dispatchEvent()` 的代码也收不到这个异常。
- 在这两个事件的监听器里调 `preventDefault()`，取消的只是运行时输出的那条默认日志。异常已经发生，被中断的代码不会恢复执行。

## 示例

### 每个 App 的起点

打印 App 的信息，等系统建好页面之后放上界面。

```js
console.log('包名', application.packageName);
console.log('版本', application.versionName, application.versionCode);
console.log('页面个数', application.activities.length);

application.addEventListener('activitycreate', (e) => {
  const activity = e.activity;
  const hello = new TextView();
  hello.text = 'Hello';
  hello.textSize = 24;
  activity.contentView = hello;

  // 内容默认铺满整个屏幕，按状态栏的高度往下挪
  activity.addEventListener('windowinsetschange', () => {
    const insets = activity.windowInsets;
    if (insets === null) return;
    hello.paddingTop = insets.systemBars.top;
  });

  console.log('页面建好了，页面个数', application.activities.length);
});
```

**效果**

- 控制台先输出三行。`nacre.config.json` 里 `applicationId` 是 `com.example.shop`、没写版本名和版本号的 App 输出：
  - `包名 com.example.shop`
  - `版本 0.1.0 1`
  - `页面个数 0`
- 随后控制台输出 `页面建好了，页面个数 1`，屏幕左上角、状态栏下面显示 `Hello`。

## 对应的 Android API

`application` 不是 `android.app.Application` 的逐项映射。它把 Android 里分散在几处的 App 级能力放在一个对象上，并且不需要 `Context`。

| Java | JS |
| --- | --- |
| `Application.ActivityLifecycleCallbacks.onActivityPostCreated` | `application.addEventListener('activitycreate', …)` |
| `Application.ActivityLifecycleCallbacks.onActivityDestroyed` | `application.addEventListener('activitydestroy', …)` |
| `context.getPackageName()` | `application.packageName` |
| `packageManager.getPackageInfo(packageName, 0).versionName` | `application.versionName` |
| `packageManager.getPackageInfo(packageName, 0).getLongVersionCode()` | `application.versionCode` |
| `context.startActivity(new Intent(Intent.ACTION_VIEW, uri))` | `application.openURL(url)` |
| 页面的 `getIntent().getData()`、`onNewIntent` | `application.addEventListener('openurl', …)` |
| `ComponentCallbacks2.onTrimMemory(level)` | `application.addEventListener('trimmemory', …)` |
| `Settings.Global.ANIMATOR_DURATION_SCALE` | `application.animatorDurationScale` |
| `context.getSharedPreferences(…)` | `application.storage` |
| `KeyStore.getInstance("AndroidKeyStore")` | `application.keyStore` |
| `context.getSystemService(AccessibilityManager.class)` | `application.accessibilityManager` |
| `context.getSystemService(ClipboardManager.class)` | `application.clipboardManager` |
| `context.getContentResolver()` | `application.contentResolver` |
| `context.getSystemService(BiometricManager.class)` | `application.biometricManager` |
| `context.getSystemService(LocationManager.class)` | `application.locationManager` |
| `context.getSystemService(NotificationManager.class)` | `application.notificationManager` |
| `Notification.Builder.setContentIntent` 的 `PendingIntent` 打开页面 | `application.addEventListener('notificationclick', …)` |
| `Notification.Builder.setDeleteIntent` | `application.addEventListener('notificationclose', …)` |
| `context.checkSelfPermission(permission)` | `application.checkSelfPermission(permission)` |

## 参见

- [处理页面和它的生命周期](../guides/activities.md)：在页面来了时建界面，前后台、配置变化、内存告警
- [处理打开 App 的链接](../guides/open-links.md)
- [申请运行时权限](../guides/permissions.md)
- [统一处理错误](../guides/handle-errors.md)
- [运行时怎么工作](how-it-works.md)：代码怎么执行、页面怎么来去、事件什么时候派发
- [`Activity`](activity.md)：页面，界面放在它上面
- [`EventTarget`](event-target.md)、[`Event`](event.md)：事件模型
