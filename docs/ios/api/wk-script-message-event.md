---
type: reference
native: WKScriptMessageEvent
---

# `WKScriptMessageEvent`

**`WKScriptMessageEvent`** 表示网页向 [`WKUserContentController`](wk-user-content-controller.md) 注册的消息通道调用 `postMessage()` 发来的一条消息。它是 [`scriptmessage`](wk-user-content-controller.md#事件) 事件的事件类。

**继承关系**：[`Event`](event.md) → `WKScriptMessageEvent`

## 构造函数

```js
new WKScriptMessageEvent(type, init?)
```

通常由运行时在派发 `scriptmessage` 时创建；测试监听器时也可以直接构造并用 `dispatchEvent()` 派发。

## 实例属性

还继承 [`Event`](event.md) 的属性。以下属性均为只读：

| 属性 | 类型 | 说明 |
| --- | --- | --- |
| `name` | `string` | 注册的消息通道名（来自 `WKScriptMessage.name`） |
| `body` | `unknown` | 网页传入的数据（经 JSON 安全转换后的结果） |
| `webView` | [`WKWebView`](wk-web-view.md) \| `null` | 发出消息的 [`WKWebView`](wk-web-view.md) |
| `isMainFrame` | `boolean` | 消息是否来自主文档（`WKFrameInfo.isMainFrame`） |

## 示例

```js
ucc.addEventListener('scriptmessage', (e) => {
  if (!e.isMainFrame || e.name !== 'bridge') return;
  console.log(e.body, e.webView?.URL);
});
```

## 对应的 iOS API

`WebKit.WKScriptMessage`。

## 参见

- [`WKUserContentController`](wk-user-content-controller.md)
- [让网页和 App 互发消息](../guides/web-page-messaging.md)
