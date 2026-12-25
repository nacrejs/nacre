---
type: reference
native: "android.app.Activity#onPause"
---

# `Activity`：`pause` 事件

**`pause`** 事件在页面离开前台时派发。

## 语法

```
activity.addEventListener('pause', (event) => { })
```

## 事件对象

普通的 [`Event`](../event.md)，不带别的字段。`target` 是页面。`cancelable` 是 `false`，`preventDefault()` 没有效果。

## 什么时候派发

页面离开前台时派发，回调在事情发生之后稍晚一点执行。

| 情况 | 依次派发 |
| --- | --- |
| 用户切到别的 App，或者 App 打开了别的 App（比如 [`openURL()`](../application/openurl.md) 打开浏览器） | `pause`、`stop` |
| 页面被关掉 | `pause`、`stop`，`application` 上的 [`activitydestroy`](../application/activitydestroy-event.md) 在 `stop` 之前 |
| App 在前台时被一条链接打开 | `pause`、`resume`，`application` 上的 [`openurl`](../application/openurl-event.md) 在两者之间 |

- 回调里读 [`lifecycleState`](lifecyclestate.md) 读到的是读那一刻的状态，可能已经走到后面去了。

## 示例

```js
application.addEventListener('activitycreate', (e) => {
  const activity = e.activity;
  const input = new EditText();
  input.paddingTop = 80;
  activity.contentView = input;

  activity.addEventListener('pause', () => {
    application.storage.set('draft', input.text);
  });
});
```

**效果**：用户离开这个页面时，输入框里的文字存进本地存储。

## 对应的 Android API

`Activity.onPause()`，AndroidX 的 `Lifecycle.Event.ON_PAUSE`。

## 参见

- [`resume`](resume-event.md)：反过来，页面到了前台
- [`stop`](stop-event.md)
- [`lifecycleState`](lifecyclestate.md)
- [处理页面和它的生命周期](../../guides/activities.md)
