---
type: reference
---

# `NotificationEvent`：`activity` 属性

**`activity`** 只读属性是用户点通知时打开的页面。按通知跳到某一页时，在这个页面上改界面。划掉通知不打开页面，这时是 `null`。

## 值

一个 [`Activity`](../activity.md)，或者 `null`。

- 只读。给它赋值抛 `TypeError`。
- `notificationclick`：App 已经有页面时，是那个已有的页面，和它 `activitycreate` 里的 `e.activity` 是同一个对象。在 Pixel 6（Android 17）上验证过它是一个 `Activity`。
- `notificationclick`，点通知让系统新建了一个页面时：是这个新页面。它的 [`activitycreate`](../application/activitycreate-event.md) 在 `notificationclick` 之前派发，所以在 `activitycreate` 里建好的界面这时已经在了。
- `notificationclose`：总是 `null`。在 Pixel 6（Android 17）上验证过。
- 自己用 [`new NotificationEvent()`](constructor.md) 建的，是构造时给的值，不给是 `null`。

## 示例

```js
/** @type {WeakMap<Activity, TextView>} */
const titles = new WeakMap();

application.addEventListener('activitycreate', (e) => {
  const title = new TextView();
  title.text = '首页';
  title.paddingTop = 80;
  e.activity.contentView = title;
  titles.set(e.activity, title);
});

application.addEventListener('notificationclick', (e) => {
  if (e.activity === null) return;
  const title = titles.get(e.activity);
  if (title === undefined) return;
  title.text = '从通知打开：' + JSON.stringify(e.data);
});
```

**效果**：用户点了 `data` 是 `{ order: 'A-1024' }` 的通知，页面上的文字从「首页」变成「从通知打开：{"order":"A-1024"}」。

## 对应的 Android API

收到点通知的 `Intent` 的那个页面：页面建好时 `getIntent()` 所在的页面，或者 `onNewIntent(intent)` 被调用的页面。

## 参见

- [`Activity`](../activity.md)
- [`notificationclick`](../application/notificationclick-event.md)
- [发通知](../../guides/notifications.md)
