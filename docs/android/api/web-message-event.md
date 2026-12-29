---
type: reference
native: android.webkit.WebMessage
---

# `WebMessageEvent`

[`WebMessagePort`](web-message-port.md) 上 [`message`](web-message-port.md#事件) 事件的事件对象，携带对端发来的消息字符串与附带的端口列表。

**继承关系**：[`Event`](event.md) → `WebMessageEvent`

## 构造函数

```js
new WebMessageEvent(type, init?)
```

## 实例属性

| 属性 | 说明 |
| --- | --- |
| `data` <small>只读</small> | 消息字符串或 `null` |
| `ports` <small>只读</small> | 随消息转移过来的只读 [`WebMessagePort`](web-message-port.md) 数组 |

## 对应的 Android API

`android.webkit.WebMessage`（对应 `WebMessagePort.WebMessageCallback.onMessage()`）。

## 参见

- [`WebMessagePort`](web-message-port.md)
- [`WebMessage`](web-message.md)
