---
type: reference
native: android.webkit.WebMessagePort
---

# `WebMessagePort`

**`WebMessagePort`** 表示 HTML5 消息通道（`MessageChannel`）的原生端口对象，由 [`webView.createWebMessageChannel()`](web-view.md#实例方法) 成对创建。把其中一端随 [`postWebMessage()`](web-view.md#实例方法) 交给网页后，App 可在保留的端口上双向收发消息。

**继承关系**：[`EventTarget`](event-target.md) → `WebMessagePort`

## 构造函数

不能用 `new` 创建，调用 `new WebMessagePort()` 抛 `TypeError`。通过 `webView.createWebMessageChannel()` 获取 `[port1, port2]`。

## 实例方法

| 方法 | 说明 |
| --- | --- |
| `postMessage(message)` | 发送一条 [`WebMessage`](web-message.md) 给对端端口 |
| `close()` | 关闭端口并释放底层连接，之后不再收发消息 |

## 事件

| 事件 | 事件类 | 什么时候派发 |
| --- | --- | --- |
| `message` | [`WebMessageEvent`](web-message-event.md) | 收到对端发来的消息；添加首个 `message` 监听时自动启用底层回调 |

## 示例

```js
const [port1, port2] = web.createWebMessageChannel();
port1.addEventListener('message', (ev) => {
  console.log('来自网页:', ev.data);
});
web.postWebMessage(new WebMessage('init', [port2]), 'https://example.com');
```

## 对应的 Android API

`android.webkit.WebMessagePort`。

## 参见

- [`WebMessage`](web-message.md)
- [`WebMessageEvent`](web-message-event.md)
- [让网页和 App 互发消息](../guides/web-page-messaging.md)
