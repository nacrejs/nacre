---
type: reference
native: android.content.Intent
status: partial
---

# `OpenURLEvent`

**`OpenURLEvent`** 是 [`application`](application.md) 上 `openurl` 事件的事件对象：当一条链接打开本 App 时派发，携带链接地址 [`url`](#实例属性) 和接收它的页面 [`activity`](#实例属性)。

**继承关系**：[`Event`](event.md) → `OpenURLEvent`

## 构造函数

```js
new OpenURLEvent(type, init)
```

- `type`：`string`。
- `init`：`{ url?: string, activity: Activity, cancelable?: boolean }`。`activity` 为必填项，省略或不是 [`Activity`](activity.md) 时抛 `TypeError`；`url` 默认为 `''`。

## 实例属性

还继承 [`Event`](event.md) 的属性。

| 属性 | 说明 |
| --- | --- |
| `url` <small>只读</small> | 打开 App 的完整 URL 字符串 |
| `activity` <small>只读</small> | 收到这条链接的 [`Activity`](activity.md) |

## 哪些事件是这个类

| 对象 | 事件 |
| --- | --- |
| [`Application`](application.md) | `openurl` |

运行时派发的 `openurl` 事件 `cancelable` 为 `false`，`target` 是 `application`。

## 示例

```js
application.addEventListener('openurl', (e) => {
  console.log(e instanceof OpenURLEvent, e.url, application.activities.includes(e.activity));
});
```

## 对应的 Android API

`android.content.Intent` 中的 `intent.getDataString()` 与接收该 `Intent` 的 `Activity`。

## 参见

- [`Application`](application.md)：`openurl` 与 `openURL()`
- [处理打开 App 的链接](../guides/open-links.md)
