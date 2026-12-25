---
type: reference
native: "android.app.Application.ActivityLifecycleCallbacks#onActivityDestroyed"
---

# `Application`：`activitydestroy` 事件

**`activitydestroy`** 事件在系统要销毁一个页面时派发。回调里页面和它的内容都还能用。

## 语法

```
application.addEventListener('activitydestroy', (event) => { })
```

## 事件对象

[`ActivityEvent`](../activity-event.md)：

| 字段 | 类型 | 含义 |
| --- | --- | --- |
| [`activity`](../activity-event/activity.md) | [`Activity`](../activity.md) | 要销毁的页面 |

`target` 是 `application`。`cancelable` 是 `false`，`preventDefault()` 没有效果，页面照样销毁。

## 什么时候派发

系统销毁页面（页面的 `onDestroy`）的那一刻，**当场**派发。

回调执行时：

- [`application.activities`](activities.md) 里还有这个页面。
- 页面的 [`contentView`](../activity/contentview.md) 还是原来的内容，内容还挂在这个页面上。

回调执行完之后：

- 页面从 `application.activities` 里拿掉。
- 它原来的内容变回[自由](../native-classes.md#视图建出来是自由的)的视图：`activity` 是 `null`，JS 里的树不变，可以放进别的页面。
- 页面的 `contentView` 读出 `null`。再写一个视图抛 `DOMException`，`name` 是 `InvalidStateError`。
- [`lifecycleState`](../activity/lifecyclestate.md) 读出 `'destroyed'`，[`windowInsets`](../activity/windowinsets.md) 读出 `null`，[`configuration`](../activity/configuration.md) 读出销毁那一刻的配置。
- 内容里正在跑的 [`animate()`](../view/animate.md) 兑现 `false`。
- 在页面上再订事件不抛，但事件不会来。

销毁之前已经排着的页面事件照样送到原来那个页面对象：用户按返回关掉页面时，页面的 [`stop`](../activity/stop-event.md) 在 `activitydestroy` 之后才到，那时 `lifecycleState` 已经是 `'destroyed'`。

页面在这些时候销毁：

- 用户按返回键或者用返回手势关掉页面，而页面的 [`handlesBack`](../activity/handlesback.md) 是 `false`。从 Android 12 起，从桌面打开的 App 在第一个页面上按返回是退到后台，页面不销毁。
- 开发者选项里开着「不保留活动」时，切到别的 App，页面就销毁。

系统结束整个进程时 JS 不再运行，也就没有这个事件。要保存的数据在页面的 [`pause`](../activity/pause-event.md) 里存，不要等到这里。

## 示例

```js
application.addEventListener('activitydestroy', (e) => {
  const content = e.activity.contentView;
  console.log('要销毁了', content !== null, application.activities.includes(e.activity));
  setTimeout(() => {
    console.log('销毁之后', e.activity.contentView, content === null ? null : content.activity);
  }, 0);
});
```

**结果**：页面被关掉时，控制台先输出 `要销毁了 true true`，接着输出 `销毁之后 null null`。

## 对应的 Android API

`Application.ActivityLifecycleCallbacks.onActivityDestroyed()`。Java 的页面子类在 `onDestroy()` 里做的清理，在这个事件里做。页面上的原生视图跟着页面一起释放，不需要逐个拆掉。

## 参见

- [`activitycreate`](activitycreate-event.md)
- [`ActivityEvent`](../activity-event.md)
- [`Activity`](../activity.md)：销毁之后每个成员读出什么
- [处理页面和它的生命周期](../../guides/activities.md)
