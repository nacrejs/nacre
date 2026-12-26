---
type: reference
native: android.app.Activity
status: partial
---

# `Activity`

**`Activity`** 是一个页面（Android 叫 Activity）：系统为 App 创建的一个窗口。界面放在页面上：把一个视图写进它的 [`contentView`](activity/contentview.md)，这个视图和它的整棵子树就显示在这个窗口里。

页面由系统创建和销毁，JS 不能自己创建。系统建好一个页面时，[`application`](application.md) 上派发 [`activitycreate`](application/activitycreate-event.md)，事件带着这个页面；要销毁时派发 [`activitydestroy`](application/activitydestroy-event.md)。现在有的页面在 [`application.activities`](application/activities.md) 里。

页面管一个窗口自己的事：它的内容、在不在前台（生命周期）、返回键、配置（屏幕大小、深色模式、语言）、窗口边衬（状态栏、导航条、键盘各占了窗口四边的多少）。

**继承关系**：[`EventTarget`](event-target.md) → `Activity`

怎么在页面来了时建界面、跟着前后台做事，见指南[处理页面和它的生命周期](../guides/activities.md)；怎么接返回键，见[处理返回键和返回手势](../guides/back.md)；怎么让内容避开状态栏和导航条，见[避开系统栏和刘海](../guides/window-insets.md)。

## 构造函数

不能用 `new` 创建。`new Activity()` 抛 `TypeError: Illegal constructor: Activity is created by the system, not by new`。从 `activitycreate` 的 `e.activity` 或者 `application.activities` 拿页面。

## 实例属性

内容：

| 属性 | 说明 |
| --- | --- |
| [`contentView`](activity/contentview.md) | 页面的内容，一个视图，没有内容时是 `null` |

生命周期：

| 属性 | 说明 |
| --- | --- |
| [`lifecycleState`](activity/lifecyclestate.md) <small>只读</small> | 生命周期状态：`'created'`、`'started'`、`'resumed'`、`'destroyed'` 等 |

配置：

| 属性 | 说明 |
| --- | --- |
| [`configuration`](activity/configuration.md) <small>只读</small> | 屏幕朝向和大小、密度、字号、深色模式、语言，一个 [`Configuration`](configuration.md) |
| [`viewConfiguration`](activity/viewconfiguration.md) <small>只读</small> | 这个页面判断触摸手势用的阈值，一个 [`ViewConfiguration`](view-configuration.md) |

返回：

| 属性 | 说明 |
| --- | --- |
| [`handlesBack`](activity/handlesback.md) | 返回键和返回手势由 JS 处理还是交给系统，默认 `false`（交给系统） |

窗口边衬和键盘：

| 属性 | 说明 |
| --- | --- |
| [`windowInsets`](activity/windowinsets.md) <small>只读</small> | 窗口边衬：状态栏、导航条、开孔、键盘各占了窗口四边的多少 |
| [`softInputAdjust`](activity/softinputadjust.md) | 键盘弹出时系统推不推窗口 |

窗口：

| 属性 | 说明 |
| --- | --- |
| [`requestedOrientation`](activity/requestedorientation.md) | 页面要的屏幕方向，默认 `'unspecified'`（由系统定） |
| [`isSecure`](activity/issecure.md) | 安全窗口：截屏、录屏、最近任务里是黑的，默认 `false` |
| [`screenBrightness`](activity/screenbrightness.md) | 页面在前台时的屏幕亮度，0–1；`null` 跟着系统 |
| [`isInMultiWindowMode`](activity/isinmultiwindowmode.md) <small>只读</small> | 现在是不是在分屏（或别的多窗口模式）里 |
| [`hasWindowFocus`](activity/haswindowfocus.md) <small>只读</small> | 窗口有没有输入焦点：拉下通知栏时是 `false` |
| [`currentFocus`](activity/currentfocus.md) <small>只读</small> | 这个页面里当前拿到焦点的 JS 视图，没有时是 `null` |
| [`volumeControlStream`](activity/volumecontrolstream.md) | 页面在前台时音量键调哪一种声音，默认 `null`（由系统决定） |
| [`recentsScreenshotEnabled`](activity/recentsscreenshotenabled.md) | 「最近使用的应用」里显示不显示页面的截图，默认 `true`。Android 13 起才有 |
| [`windowInsetsController`](activity/windowinsetscontroller.md) <small>只读</small> | 藏起、显示系统栏，设栏上图标的深浅，一个 [`WindowInsetsController`](window-insets-controller.md) |

自动填充：

| 属性 | 说明 |
| --- | --- |
| [`autofillManager`](activity/autofillmanager.md) <small>只读</small> | 这个页面的自动填充：开没开，告诉系统一次填写完成了还是放弃了，一个 [`AutofillManager`](autofill-manager.md) |

## 实例方法

| 方法 | 说明 |
| --- | --- |
| [`finish()`](activity/finish.md) | 关掉页面，任务留在最近任务里 |
| [`finishAndRemoveTask()`](activity/finishandremovetask.md) | 关掉页面，并把它的任务从最近任务里拿掉 |
| [`moveTaskToBack()`](activity/movetasktoback.md) | 把页面所在的任务退到后台，不关页面 |
| [`reportFullyDrawn()`](activity/reportfullydrawn.md) | 告诉系统页面的内容都画出来了，系统用它统计启动时间 |

申请运行时权限：

| 方法 | 说明 |
| --- | --- |
| [`requestPermissions()`](activity/requestpermissions.md) | 用系统的对话框向用户申请权限 |
| [`shouldShowRequestPermissionRationale()`](activity/shouldshowrequestpermissionrationale.md) | 系统是否建议先向用户解释为什么要这个权限 |

选照片和视频：

| 方法 | 说明 |
| --- | --- |
| [`pickVisualMedia()`](activity/pickvisualmedia.md) | 打开系统的照片选择器，让用户选照片或视频，不用申请权限 |
| [`takePicture()`](activity/takepicture.md) | 调起系统相机拍一张照片并存进 App 沙盒文件 |

分享：

| 方法 | 说明 |
| --- | --- |
| [`canShare()`](activity/canshare.md) | 不弹分享面板，先检查文本、链接或本地文件能不能分享 |
| [`share()`](activity/share.md) | 打开系统分享面板，分享文本、链接或沙盒内的本地文件 |

继承 [`EventTarget`](event-target.md) 的 [`addEventListener()`](event-target/addeventlistener.md)、[`removeEventListener()`](event-target/removeeventlistener.md)、[`dispatchEvent()`](event-target/dispatchevent.md)。

## 事件

事件名全部小写，没有分隔符。页面上的事件要在 `activitycreate` 的回调里订：订之前已经发生的不会补发。

生命周期：

| 事件 | 什么时候派发 |
| --- | --- |
| [`start`](activity/start-event.md) | 页面看得见了 |
| [`resume`](activity/resume-event.md) | 页面到了前台，接收用户的操作 |
| [`pause`](activity/pause-event.md) | 页面离开前台 |
| [`stop`](activity/stop-event.md) | 页面看不见了 |

返回（只在 [`handlesBack`](activity/handlesback.md) 是 `true` 时派发）：

| 事件 | 什么时候派发 |
| --- | --- |
| [`backstart`](activity/backstart-event.md) | 返回手势开始，或者按了返回键 |
| [`backprogress`](activity/backprogress-event.md) | 返回手势进行中，手指移动 |
| [`back`](activity/back-event.md) | 返回完成：手势滑过去松手，或者按了返回键 |
| [`backcancel`](activity/backcancel-event.md) | 返回手势放弃：滑回边缘松手 |

配置：

| 事件 | 什么时候派发 |
| --- | --- |
| [`configurationchange`](activity/configurationchange-event.md) | 页面的配置变了：转屏、分屏、切深色模式、改字号、换语言 |

窗口边衬：

| 事件 | 什么时候派发 |
| --- | --- |
| [`windowinsetschange`](activity/windowinsetschange-event.md) | 窗口边衬变了 |
| [`windowinsetsanimationprepare`](activity/windowinsetsanimationprepare-event.md) | 窗口边衬的一次动画要开始，比如键盘要弹出 |
| [`windowinsetsanimationstart`](activity/windowinsetsanimationstart-event.md) | 窗口边衬的一次动画开始 |
| [`windowinsetsanimationprogress`](activity/windowinsetsanimationprogress-event.md) | 动画进行中的每一帧 |
| [`windowinsetsanimationend`](activity/windowinsetsanimationend-event.md) | 窗口边衬的一次动画结束 |

窗口：

| 事件 | 什么时候派发 |
| --- | --- |
| [`multiwindowmodechange`](activity/multiwindowmodechange-event.md) | 进入或离开分屏（多窗口模式） |
| [`focus`](activity/focus-event.md) | 窗口拿到输入焦点，比如收起了通知栏 |
| [`blur`](activity/blur-event.md) | 窗口失去输入焦点，比如拉下了通知栏 |
| [`screenshot`](activity/screenshot-event.md) | 页面显示着时用户截了屏。Android 14 起才有，要声明权限 |

页面上的 `focus`、`blur` 说的是整个窗口，和视图上的 [`focus`](view/focus-event.md)、[`blur`](view/blur-event.md) 是不同的事件。

页面建好、销毁、被链接打开不在页面上派发，在 `application` 上：[`activitycreate`](application/activitycreate-event.md)、[`activitydestroy`](application/activitydestroy-event.md)、[`openurl`](application/openurl-event.md)。在页面上订 `create`、`destroy`、`openurl` 不报错，它们是自定义事件，运行时不会派发。

页面也可以监听和派发自己定义的事件，事件名可以是任意字符串，只要不和上面的相同。

## 事件什么时候派发、能不能取消

| 事件 | 什么时候执行回调 | `cancelable` |
| --- | --- | --- |
| 生命周期、返回、`configurationchange`、`multiwindowmodechange`、`focus`、`blur`、`screenshot` | 事情发生之后稍晚一点，系统那边的处理已经结束 | `false` |
| `windowinsetschange` 和窗口边衬动画的四个事件 | 当场：系统分发边衬、排这一帧的那一刻。回调里改的界面这一帧就生效 | `false` |

不能取消的事件上调 `preventDefault()` 没有效果，也不报错。运行时派发的这些事件，`target` 都是页面。

## 页面销毁之后

页面销毁（`activitydestroy` 派发完）之后，JS 可能还拿着它。这时：

| 成员 | 怎么样 |
| --- | --- |
| `contentView` | 读出 `null`。原来的内容变回自由的视图，JS 里的树不变，可以放进别的页面。写一个视图抛 `InvalidStateError`，写 `null` 什么都不做 |
| `lifecycleState` | `'destroyed'` |
| `windowInsets` | `null` |
| `configuration`、`viewConfiguration` | 销毁那一刻的值，每次读还是新的一份 |
| `handlesBack`、`softInputAdjust` | 照样读写，不再起作用 |
| `requestedOrientation`、`isSecure`、`screenBrightness`、`isInMultiWindowMode`、`volumeControlStream`、`recentsScreenshotEnabled` | 读出销毁那一刻的值。可写的照样读写，不再起作用 |
| `hasWindowFocus` | `false` |
| `windowInsetsController` | 还是同一个对象。它的 `systemBarsBehavior`、`systemBarsAppearance` 照样读写，不再起作用；`hide()`、`show()` 抛 `InvalidStateError` |
| `autofillManager` | 还是同一个对象。它的 `isEnabled`、`hasEnabledAutofillServices`、`isAutofillSupported` 读出销毁那一刻的值；`commit()`、`cancel()`、`requestAutofill()` 抛 `InvalidStateError` |
| `finish()`、`finishAndRemoveTask()`、`moveTaskToBack()`、`reportFullyDrawn()` | 抛 `InvalidStateError` |
| `requestPermissions()`、`shouldShowRequestPermissionRationale()` | 抛 `InvalidStateError`。销毁时还在等用户回答的申请，`Promise` 拒绝，错误是 `AbortError` |
| `pickVisualMedia()` | 抛 `InvalidStateError`。销毁时还开着的照片选择器，`Promise` 拒绝，错误是 `AbortError` |
| `takePicture()` | 抛 `InvalidStateError`。销毁时还开着的拍照请求，`Promise` 拒绝，错误是 `AbortError` |
| `canShare()`、`share()` | `canShare()` 返回 `false`；`share()` 拒绝并给出 `InvalidStateError`；销毁时还开着的分享面板，`Promise` 拒绝，错误是 `AbortError` |
| 事件 | 再订阅不报错，运行时不会再派发。JS 自己 `dispatchEvent()` 的事件照常 |

## 示例

### 建界面，跟着前后台做事

```js
application.addEventListener('activitycreate', (e) => {
  const activity = e.activity;

  const label = new TextView();
  label.text = 'Hello';
  label.textSize = 24;
  activity.contentView = label;

  activity.addEventListener('windowinsetschange', () => {
    const insets = activity.windowInsets;
    if (insets === null) return;
    label.paddingTop = insets.systemBars.top;
  });

  activity.addEventListener('resume', () => console.log('到前台了', activity.lifecycleState));
  activity.addEventListener('stop', () => console.log('看不见了', activity.lifecycleState));
});
```

**效果**

- 屏幕左上角、状态栏下面显示 `Hello`，控制台输出 `到前台了 resumed`。
- 用户切到别的 App 时输出 `看不见了 created`。

## 对应的 Android API

JS 不写页面的子类：Java 里覆写的回调，这里是事件；Java 里在 `onCreate()` 里做的事，这里在 `application` 的 `activitycreate` 里做。

| Java | JS |
| --- | --- |
| `setContentView(view)` | `activity.contentView = view` |
| `getLifecycle().getCurrentState()` | `activity.lifecycleState` |
| `onStart()`、`onResume()`、`onPause()`、`onStop()` | `start`、`resume`、`pause`、`stop` 事件 |
| `getOnBackPressedDispatcher().addCallback(callback)`，`callback.setEnabled(…)` | `activity.handlesBack` |
| `OnBackPressedCallback` 的 `handleOnBackStarted`、`handleOnBackProgressed`、`handleOnBackPressed`、`handleOnBackCancelled` | `backstart`、`backprogress`、`back`、`backcancel` 事件 |
| `getResources().getConfiguration()` | `activity.configuration` |
| `onConfigurationChanged(newConfig)` | `configurationchange` 事件 |
| `ViewConfiguration.get(activity)` | `activity.viewConfiguration` |
| `getWindow().getDecorView().getRootWindowInsets()` | `activity.windowInsets` |
| `getWindow().setSoftInputMode(…)` | `activity.softInputAdjust` |
| `setRequestedOrientation(…)`、`getRequestedOrientation()` | `activity.requestedOrientation` |
| `getWindow().addFlags(FLAG_SECURE)`、`clearFlags(FLAG_SECURE)` | `activity.isSecure` |
| `getWindow().getAttributes().screenBrightness`，改完 `setAttributes(attrs)` | `activity.screenBrightness` |
| `isInMultiWindowMode()` | `activity.isInMultiWindowMode` |
| `onMultiWindowModeChanged(…)` | `multiwindowmodechange` 事件 |
| `getWindow().getInsetsController()` | `activity.windowInsetsController` |
| `hasWindowFocus()` | `activity.hasWindowFocus` |
| `onWindowFocusChanged(hasFocus)` | `focus`、`blur` 事件 |
| `setVolumeControlStream(…)`、`getVolumeControlStream()` | `activity.volumeControlStream` |
| `setRecentsScreenshotEnabled(…)` | `activity.recentsScreenshotEnabled` |
| `reportFullyDrawn()` | `activity.reportFullyDrawn()` |
| `finish()`、`finishAndRemoveTask()`、`moveTaskToBack(nonRoot)` | `activity.finish()`、`activity.finishAndRemoveTask()`、`activity.moveTaskToBack({ nonRoot })` |
| `requestPermissions(permissions, requestCode)` 和 `onRequestPermissionsResult(…)` | `await activity.requestPermissions(permissions)` |
| `shouldShowRequestPermissionRationale(permission)` | `activity.shouldShowRequestPermissionRationale(permission)` |
| `registerForActivityResult(new PickVisualMedia(), callback)`，再 `launcher.launch(request)` | `await activity.pickVisualMedia(options)` |
| `registerForActivityResult(new TakePicture(), callback)` 与 `FileProvider` | `await activity.takePicture(options)` |
| `Intent.createChooser(sendIntent, title, intentSender)` 与 `FileProvider` | `activity.canShare(options)`、`await activity.share(options)` |
| `getSystemService(AutofillManager.class)` | `activity.autofillManager` |
| `registerScreenCaptureCallback(executor, callback)`、`unregisterScreenCaptureCallback(callback)` | `screenshot` 事件 |
| `onCreate()`、`onDestroy()` | `application` 上的 `activitycreate`、`activitydestroy` 事件 |

## 参见

- [处理页面和它的生命周期](../guides/activities.md)
- [处理返回键和返回手势](../guides/back.md)
- [避开系统栏和刘海](../guides/window-insets.md)
- [申请运行时权限](../guides/permissions.md)
- [让用户选照片，把图片存进相册](../guides/photos.md)
- [`Application`](application.md)
- [`WindowInsetsController`](window-insets-controller.md)：藏起、显示系统栏
- [`AutofillManager`](autofill-manager.md)：自动填充
- [运行时怎么工作](how-it-works.md#页面会来也会走)
- [`EventTarget`](event-target.md)、[`Event`](event.md)：事件模型
