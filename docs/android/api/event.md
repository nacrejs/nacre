---
type: reference
native: Event
status: partial
---

# `Event`

**`Event`** 表示一次事件：发生了什么（事件名）、派发给了谁、能不能取消。它是所有事件对象的基类，监听器收到的就是它或它的子类。它由运行时提供，是全局的类，可以用 `new Event(type, { cancelable })` 自己构造，再用 [`dispatchEvent()`](event-target/dispatchevent.md) 派发。

带别的数据的事件是它的子类，在它的基础上多带一些字段，比如 [`ErrorEvent`](error-event.md)、[`MotionEvent`](motion-event.md)。全部子类见[带字段的事件](#带字段的事件)。

**继承关系**：`Event`

## 构造函数

[`Event()`](event/constructor.md)

创建一个事件对象。

## 实例属性

| 属性 | 说明 |
| --- | --- |
| [`type`](event/type.md) <small>只读</small> | 事件名 |
| [`cancelable`](event/cancelable.md) <small>只读</small> | `preventDefault()` 有没有效果 |
| [`target`](event/target.md) <small>只读</small> | 事件派发到的对象 |
| [`currentTarget`](event/currenttarget.md) <small>只读</small> | 和 `target` 相同，因为没有冒泡 |
| [`defaultPrevented`](event/defaultprevented.md) <small>只读</small> | 有没有监听器调过 `preventDefault()` 并且生效了 |

## 实例方法

| 方法 | 说明 |
| --- | --- |
| [`preventDefault()`](event/preventdefault.md) | 取消事件的默认动作 |
| [`stopImmediatePropagation()`](event/stopimmediatepropagation.md) | 同一个对象上排在后面的监听器不再执行 |
| [`stopPropagation()`](event/stoppropagation.md) | 什么都不做，因为没有冒泡 |

## 系统派发的事件不能取消

系统派发的事件，`cancelable` 一律是 `false`：回调执行时事情已经发生，`preventDefault()` 不起作用。例外是系统当场来问、要立刻给答案的事件，各在自己的页面上写明。`application` 的 `error` 和 `unhandledrejection` 的 `cancelable` 是 `true`。

## 带字段的事件

除了 `type`、`target` 还带别的数据的事件，是 `Event` 的子类。一种字段组合是一个类：视图的触摸事件都是 [`MotionEvent`](motion-event.md)，带 `pointers`、`actionIndex` 等字段；视图的 `click` 不带数据，是普通的 `Event`。

- **每个子类都是全局的类。** 能用 `instanceof` 判断，能用 `new` 建一个，再用 `dispatchEvent()` 派发出去试监听器。构造函数的第二个参数里给字段的值，没给的取默认值；`cancelable` 也从这里给。给的值按字段的类型转换，和别处的 API 一样：数用 `Number()` 转、字符串用 `String()` 转，原生对象不转；转换不了抛 `TypeError`。每个字段怎么转，见各个构造函数页。
- **字段是只读的。** 给它们赋值抛 `TypeError`。唯一例外是允许在内部状态流转中写入 [`ReceiveContentEvent`](receive-content-event.md) 的 `remaining` 等显式标注可写的字段。
- **字段在原型上，不在事件对象自己身上。** `Object.keys(event)`、`{ ...event }`、`JSON.stringify(event)` 拿不到它们。要转存或打日志，一个一个读出来。
- **监听器的参数按事件名定类型。** `view.addEventListener('touchstart', (e) => e.pointers)` 里 `e` 就是 `MotionEvent`，不用转换类型。事件名写错时 `e` 是普通的 `Event`，读事件特有的字段时类型检查会报错。一个变量的类型是几个类的联合时（比如 `WebSocket | View`），有时在它上面调不了 `addEventListener()`，类型检查报 `This expression is not callable`：分开写，或者先把它当成 `EventTarget`。

```js
application.addEventListener('activitycreate', (ev) => {
  const box = new View(ev.activity);
  box.addEventListener('touchstart', (e) => {
    console.log(e instanceof MotionEvent, Object.keys(e).includes('pointers'), e.pointers.length);
  });
  box.dispatchEvent(new MotionEvent('touchstart', { pointers: [{ x: 10, y: 20 }] }));
});
```

**效果**：输出 `true false 1`：`pointers` 读得到，但不在 `Object.keys()` 里。

子类和用到它们的事件：

| 类 | 哪些事件 |
| --- | --- |
| **Web 标准** | |
| [`CustomEvent`](custom-event.md) | 原生模块的事件 |
| [`MessageEvent`](message-event.md) | `WebSocket` 的 `message` |
| [`CloseEvent`](close-event.md) | `WebSocket` 的 `close` |
| [`ErrorEvent`](error-event.md) | `application` 和 `WebSocket` 的 `error` |
| [`PromiseRejectionEvent`](promise-rejection-event.md) | `application` 的 `unhandledrejection` |
| **App 和页面** | |
| [`ActivityEvent`](activity-event.md) | `application` 的 `activitycreate`、`activitydestroy` 等页面事件 |
| [`OpenURLEvent`](open-url-event.md) | `application` 的 `openurl` |
| [`TrimMemoryEvent`](trim-memory-event.md) | `application` 的 `trimmemory` |
| [`BackEvent`](back-event.md) | `Activity` 的 `backstart`、`backprogress` |
| [`WindowInsetsEvent`](window-insets-event.md) | `View` 的 `insetschange` |
| [`WindowInsetsAnimationEvent`](window-insets-animation-event.md) | `View` 的 `insetsanimationprepare`、`insetsanimationstart`、`insetsanimationend` |
| [`WindowInsetsAnimationProgressEvent`](window-insets-animation-progress-event.md) | `View` 的 `insetsanimationprogress` |
| **视图与列表** | |
| [`ScrollEvent`](scroll-event.md) | `View`、`ScrollView`、`HorizontalScrollView`、`RecyclerView` 的 `scroll` |
| [`ScrollStateEvent`](scroll-state-event.md) | `RecyclerView` 的 `scrollstatechange` |
| **触摸和输入** | |
| [`MotionEvent`](motion-event.md) | `View` 的 `touchstart`、`touchmove`、`touchend`、`touchcancel` |
| [`TouchInterceptEvent`](touch-intercept-event.md) | `ViewGroup` 的 `touchintercept` |
| [`InputEvent`](input-event.md) | `EditText` 的 `beforeinput`、`input` |
| [`EditorActionEvent`](editor-action-event.md) | `EditText` 的 `editoraction` |
| [`ReceiveContentEvent`](receive-content-event.md) | `View` 的 `receivecontent` |
| [`AccessibilityActionEvent`](accessibility-action-event.md) | `View` 的 `accessibilityaction` |
| **系统能力** | |
| [`BiometricAuthHelpEvent`](biometric-auth-help-event.md) | `BiometricManager` 的 `authhelp` |
| [`LocationChangeEvent`](location-change-event.md) | `LocationManager` 的 `locationchange` |
| [`NotificationEvent`](notification-event.md) | `NotificationManager` 的 `notificationclick`、`notificationaction`、`notificationdismiss` |
| [`ChannelBlockChangeEvent`](channel-block-change-event.md) | `NotificationManager` 的 `channelblockchange` |
| [`NetworkEvent`](network-event.md) | `ConnectivityManager` 的 `available`、`lost` |
| [`NetworkCapabilitiesEvent`](network-capabilities-event.md) | `ConnectivityManager` 的 `capabilitieschange` |
| [`NetworkBlockedEvent`](network-blocked-event.md) | `ConnectivityManager` 的 `blockedstatuschange` |
| **网页** | |
| [`WebResourceRequestEvent`](web-resource-request-event.md) | `WebView` 的 `overrideurlloading` |
| [`WebViewPageEvent`](web-view-page-event.md) | `WebView` 的 `pagestarted`、`pagecommitvisible`、`pagefinished` |
| [`WebViewErrorEvent`](web-view-error-event.md) | `WebView` 的 `receivederror` |
| [`WebViewHttpErrorEvent`](web-view-http-error-event.md) | `WebView` 的 `receivedhttperror` |
| [`WebViewRenderProcessGoneEvent`](web-view-render-process-gone-event.md) | `WebView` 的 `renderprocessgone` |
| [`WebViewTitleEvent`](web-view-title-event.md) | `WebView` 的 `receivedtitle` |
| [`WebViewProgressEvent`](web-view-progress-event.md) | `WebView` 的 `progresschanged` |
| [`WebViewConsoleMessageEvent`](web-view-console-message-event.md) | `WebView` 的 `consolemessage` |
| [`WebViewCreateWindowEvent`](web-view-create-window-event.md) | `WebView` 的 `createwindow` |
| [`WebMessageEvent`](web-message-event.md) | `WebMessagePort` 的 `message` |
| **数据** | |
| [`SharedPreferencesChangeEvent`](shared-preferences-change-event.md) | `SharedPreferences` 的 `change` |

## 示例

```js
application.addEventListener('beforelogout', (e) => {
  console.log(e.type, e.cancelable, e.target === application);
  e.preventDefault();
});

const event = new Event('beforelogout', { cancelable: true });
application.dispatchEvent(event);
console.log(event.defaultPrevented);
```

**结果**：依次输出 `beforelogout true true` 和 `true`。

## 参见

- [`EventTarget`](event-target.md)
