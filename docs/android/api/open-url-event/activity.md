---
type: reference
---

# `OpenURLEvent`：`activity` 属性

**`activity`** 只读属性是收到这条链接的页面。按链接跳到某一页时，在这个页面上改界面。

## 值

一个 [`Activity`](../activity.md)。

- 只读。给它赋值抛 `TypeError`。
- App 开着、已经有页面时，是那个已有的页面，和它 `activitycreate` 里的 `e.activity` 是同一个对象。
- 链接让系统新建了一个页面时，是这个新页面。它的 [`activitycreate`](../application/activitycreate-event.md) 在 `openurl` 之前派发，所以在 `activitycreate` 里建好的界面这时已经在了。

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

application.addEventListener('openurl', (e) => {
  const title = titles.get(e.activity);
  if (title === undefined) return;
  title.text = '打开了 ' + e.url;
});
```

**效果**：App 被 `myapp://orders/42` 打开时，页面上的文字从「首页」变成「打开了 myapp://orders/42」。

## 对应的 Android API

收到 `Intent` 的那个页面：页面建好时 `getIntent()` 所在的页面，或者 `onNewIntent(intent)` 被调用的页面。

## 参见

- [`OpenURLEvent`](../open-url-event.md)
- [`Activity`](../activity.md)
- [处理打开 App 的链接](../../guides/open-links.md)
