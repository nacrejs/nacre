---
type: reference
native: WKUserScript
---

# `WKUserScript`

**`WKUserScript`** 表示一段在网页加载时由系统自动注入的 JavaScript 脚本，通过 [`WKUserContentController.addUserScript()`](wk-user-content-controller.md) 添加。

**继承关系**：`EventTarget` → `NSObject` → `WKUserScript`

## 构造函数

```js
new WKUserScript(source, options)
```

- `source`：要注入网页执行的 JS 源码字符串。
- `options`：
  - `injectionTime`：`'atDocumentStart'`（建好 document 后、其余脚本运行前）或 `'atDocumentEnd'`（文档解析完、子资源仍在加载时）。传其他值抛 `TypeError`。
  - `forMainFrameOnly`：布尔值，`true` 表示只注入主文档，`false` 表示同时注入子 `<iframe>`。

## 实例属性

| 属性 | 说明 |
| --- | --- |
| `source` <small>只读</small> | 注入脚本源码字符串 |
| `injectionTime` <small>只读</small> | 注入时机（`'atDocumentStart'` 或 `'atDocumentEnd'`） |
| `isForMainFrameOnly` <small>只读</small> | 是否仅注入主文档 |

## 示例

```js
const script = new WKUserScript('window.__appTag = "v1";', {
  injectionTime: 'atDocumentStart',
  forMainFrameOnly: true,
});
```

## 对应的 iOS API

`WebKit.WKUserScript`。

## 参见

- [`WKUserContentController`](wk-user-content-controller.md)
- [让网页和 App 互发消息](../guides/web-page-messaging.md)
