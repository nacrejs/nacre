---
type: reference
native: WKUserContentController
---

# `WKUserContentController`

**`WKUserContentController`** 负责管理注入网页的用户脚本（[`WKUserScript`](wk-user-script.md)）以及网页发向 App 的原生消息通道（`window.webkit.messageHandlers`）。

怎么用它让网页给 App 发消息，见指南[让网页和 App 互发消息](../guides/web-page-messaging.md)。

**继承关系**：`EventTarget` → `NSObject` → `WKUserContentController`

## 构造函数

```js
new WKUserContentController()
```

新建一个脚本与消息控制器，赋给 [`WKWebViewConfiguration.userContentController`](wk-web-view-configuration.md) 后再建 `WKWebView`。也可以直接读取默认配置的 `web.configuration.userContentController`。

## 实例属性

| 属性 | 说明 |
| --- | --- |
| `userScripts` <small>只读</small> | 当前已添加的 [`WKUserScript`](wk-user-script.md) 数组 |

## 实例方法

| 方法 | 说明 |
| --- | --- |
| `addUserScript(userScript)` | 注册一段注入脚本 |
| `removeAllUserScripts()` | 移除全部注入脚本 |
| `addScriptMessageHandler(name)` | 注册名为 `name` 的消息通道，使网页能调 `window.webkit.messageHandlers[name].postMessage(...)`；`name` 不能为空或重复注册 |
| `removeScriptMessageHandlerForName(name)` | 注销指定名字的消息通道 |
| `removeAllScriptMessageHandlers()` | 注销全部消息通道 |

## 事件

| 事件 | 事件类 | 什么时候派发 |
| --- | --- | --- |
| `scriptmessage` | [`WKScriptMessageEvent`](wk-script-message-event.md) | 网页向已注册的消息通道调用 `postMessage()` 时派发 |

## 示例

```js
const ucc = new WKUserContentController();
ucc.addUserScript(new WKUserScript('window.appReady = true;', {
  injectionTime: 'atDocumentStart',
  forMainFrameOnly: true,
}));
ucc.addScriptMessageHandler('bridge');
ucc.addEventListener('scriptmessage', (e) => {
  console.log(e.name, e.isMainFrame, e.body);
});

const cfg = new WKWebViewConfiguration();
cfg.userContentController = ucc;
const web = new WKWebView(cfg);
```

## 对应的 iOS API

`WebKit.WKUserContentController`、`WKScriptMessageHandler`。

## 参见

- [`WKUserScript`](wk-user-script.md)
- [`WKScriptMessageEvent`](wk-script-message-event.md)
- [让网页和 App 互发消息](../guides/web-page-messaging.md)
