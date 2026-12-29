---
type: reference
native: android.app.Activity
status: partial
---

# `Activity`

**`Activity`** 表示 Android 系统为 App 创建的一个页面窗口。创建视图（`new View(activity)`）需要传入它，随后调用 [`setContentView(view)`](#实例方法) 把根视图挂到窗口上显示。

页面由系统创建和销毁，不能在 JS 里直接用 `new` 创建。系统建好页面时在 [`application`](application.md) 上派发 [`activitycreate`](application.md#事件)，销毁时派发 [`activitydestroy`](application.md#事件)；当前存在的页面在 `application.activities` 中。

**继承关系**：[`EventTarget`](event-target.md) → `Activity`

详见指南[处理页面和它的生命周期](../guides/activities.md)、[处理返回键和返回手势](../guides/back.md)和[避开系统栏和刘海](../guides/window-insets.md)。

## 构造函数

不能用 `new` 创建。`new Activity()` 抛 `TypeError`。请从 `activitycreate` 事件的 `e.activity` 或 `application.activities` 获取。

## 实例属性

| 属性 | 说明 |
| --- | --- |
| `density` <small>只读</small> | 当前屏幕的像素密度倍数（1 dp 等于多少原生 `px`），与 `configuration.density` 一致 |
| `lifecycleState` <small>只读</small> | 当前生命周期状态：`'initialized'`、`'created'`、`'started'`、`'resumed'` 或 `'destroyed'` |
| `configuration` <small>只读</small> | 当前配置快照对象，包含 `orientation`（`'portrait' \| 'landscape' \| null`）、`screenWidthDp`、`screenHeightDp`、`smallestScreenWidthDp`、`density`、`fontScale`、`isNightModeActive`、`locales`、`layoutDirection`（`'ltr' \| 'rtl'`） |
| `currentFocus` <small>只读</small> | 页面内当前获得焦点的 [`View`](view.md)，没有时为 `null` |
| `handlesBack` | 返回键与返回手势是否由 JS 处理，默认 `false`（由系统处理） |
| `softInputAdjust` | 软键盘弹出时的窗口调整模式：`'unspecified'`（默认）、`'resize'`、`'pan'`、`'nothing'`；写入非法字符串输出警告并保持原值 |
| `windowInsetsController` <small>只读</small> | [`WindowInsetsController`](window-insets-controller.md) 实例，可能为 `null` |
| `requestedOrientation` | 请求的屏幕方向（如 `'unspecified'`、`'portrait'`、`'landscape'`、`'sensorPortrait'` 等共 16 种）；写入非法值输出警告并保持原值 |
| `isSecure` | 是否设为安全窗口（`FLAG_SECURE`：截屏、录屏及最近任务预览为黑屏），默认 `false` |
| `screenBrightness` | 页面在前台时的屏幕亮度（`0` 到 `1`），`null` 表示跟随系统（默认）；写入 `null` 或 `undefined` 恢复跟随系统，超出范围抛 `RangeError`，非数字抛 `TypeError` |
| `isInMultiWindowMode` <small>只读</small> | 当前是否处于分屏或多窗口模式 |
| `hasWindowFocus` <small>只读</small> | 当前窗口是否拥有输入焦点（拉下通知栏或弹出系统权限弹窗时为 `false`） |
| `volumeControlStream` | 前台时音量键控制的音频流（`'voiceCall'`、`'system'`、`'ring'`、`'music'`、`'alarm'`、`'notification'`、`'dtmf'`、`'accessibility'`、`'assistant'`）或 `null`（默认跟随系统） |
| `recentsScreenshotEnabled` | 最近任务中是否保留页面截图（Android 13 及以上存在），默认 `true` |
| `autofillManager` <small>只读</small> | 当前页面的 [`AutofillManager`](autofill-manager.md) 实例 |

## 实例方法

还继承 [`EventTarget`](event-target.md) 的 `addEventListener()`、`removeEventListener()` 和 `dispatchEvent()`。

| 方法 | 说明 |
| --- | --- |
| `setContentView(view)` | 把根视图设置到窗口中显示 |
| `showSoftInput(view)` | 为指定视图请求弹出软键盘，返回 `boolean` |
| `hideSoftInput(view?)` | 隐藏软键盘（可选指定视图或 `null`），返回 `boolean` |
| `finish()` | 关闭当前页面；销毁后再次调用抛 `InvalidStateError` |
| `finishAndRemoveTask()` | 关闭当前页面并从最近任务中移除任务 |
| `moveTaskToBack(options?)` | 将所在任务退到后台（可选 `{ nonRoot?: boolean }`）；参数非对象抛 `TypeError`，销毁后调用抛 `InvalidStateError` |
| `reportFullyDrawn()` | 通知系统首屏内容已绘制完成；销毁后调用抛 `InvalidStateError` |
| `requestPermissions(permissions)` | 弹出系统权限对话框申请权限（接收 `Iterable<string>`），返回 `Promise<Record<string, 'granted' \| 'denied'>>`；含未声明权限、空数组或并发请求等情况分别抛 `TypeError`、`RangeError`、`InvalidStateError` |
| `shouldShowRequestPermissionRationale(permission)` | 返回系统是否建议先向用户展示权限说明；缺参或空串抛 `TypeError`，页面销毁后抛 `InvalidStateError` |
| `pickVisualMedia(options?)` | 打开系统照片选择器，返回所选媒体 URI 数组 `Promise<string[]>` |
| `takePicture(options?)` | 调用系统相机拍照，返回图片路径或 `null`（`Promise<string \| null>`） |
| `canShare(options)` | 检查分享参数是否有效并可分享，返回 `boolean` |
| `share(options)` | 调起系统分享面板，返回 `Promise<ShareResult>` |

## 事件

| 事件 | 事件类 | 什么时候派发 |
| --- | --- | --- |
| `start` | [`Event`](event.md) | 页面变为可见 |
| `resume` | [`Event`](event.md) | 页面进入前台并可交互 |
| `pause` | [`Event`](event.md) | 页面离开前台 |
| `stop` | [`Event`](event.md) | 页面不再可见 |
| `backstart` | [`BackEvent`](back-event.md) | `handlesBack` 为 `true` 时，返回手势开始或按下返回键（Android 14+） |
| `backprogress` | [`BackEvent`](back-event.md) | `handlesBack` 为 `true` 时，返回手势拖动过程（Android 14+） |
| `back` | [`Event`](event.md) | `handlesBack` 为 `true` 时，完成返回操作 |
| `backcancel` | [`Event`](event.md) | `handlesBack` 为 `true` 时，放弃返回手势（Android 14+） |
| `configurationchange` | [`Event`](event.md) | 屏幕方向、深色模式、字体缩放、语言或尺寸配置变化 |
| `multiwindowmodechange` | [`Event`](event.md) | 进入或退出多窗口/分屏模式 |
| `focus` | [`Event`](event.md) | 窗口获得焦点 |
| `blur` | [`Event`](event.md) | 窗口失去焦点 |
| `screenshot` | [`Event`](event.md) | 页面显示期间用户触发系统截屏（Android 14+） |
| `windowinsetsanimationprepare` | [`WindowInsetsAnimationEvent`](window-insets-animation-event.md) | 窗口边衬动画准备开始 |
| `windowinsetsanimationstart` | [`WindowInsetsAnimationEvent`](window-insets-animation-event.md) | 窗口边衬动画开始 |
| `windowinsetsanimationprogress` | [`WindowInsetsAnimationProgressEvent`](window-insets-animation-progress-event.md) | 窗口边衬动画逐帧推进 |
| `windowinsetsanimationend` | [`WindowInsetsAnimationEvent`](window-insets-animation-event.md) | 窗口边衬动画结束 |

注意：页面窗口边衬的变化事件 `insetschange` 和读取属性 `rootWindowInsets` 定义在 [`View`](view.md) 上（见[避开系统栏和刘海](../guides/window-insets.md)）。

## 示例

```js
application.addEventListener('activitycreate', (e) => {
  const activity = e.activity;
  const root = new FrameLayout(activity);
  const label = new TextView(activity);
  label.text = 'Density: ' + activity.density;
  label.setTextSize(0, Math.round(18 * activity.density));
  root.addView(label);
  activity.setContentView(root);

  root.addEventListener('insetschange', (ev) => {
    const bars = ev.insets.getInsets(WindowInsetsType.systemBars());
    root.setPadding(bars.left, bars.top, bars.right, bars.bottom);
  });

  activity.addEventListener('resume', () => console.log('resumed'));
  activity.addEventListener('pause', () => console.log('paused'));
});
```

## 对应的 Android API

`android.app.Activity` 与 `androidx.activity.ComponentActivity`。

## 参见

- [`Application`](application.md)
- [`WindowInsetsController`](window-insets-controller.md)
- [`WindowInsetsAnimation`](window-insets-animation.md)
- [处理页面和它的生命周期](../guides/activities.md)
- [处理返回键和返回手势](../guides/back.md)
- [避开系统栏和刘海](../guides/window-insets.md)
