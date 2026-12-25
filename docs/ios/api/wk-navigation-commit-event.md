---
type: reference
native: WKNavigationCommitEvent
---

# `WKNavigationCommitEvent`

**`WKNavigationCommitEvent`** 表示 [`WKWebView`](wk-web-view.md) 的主文档开始接收并提交新内容时派发的 [`commit`](wk-web-view.md#事件) 事件。

**继承关系**：[`Event`](event.md) → `WKNavigationCommitEvent`

## 构造函数

```js
new WKNavigationCommitEvent(type, init?)
```

## 实例属性

还继承 [`Event`](event.md) 的属性。以下属性为只读：

| 属性 | 类型 | 说明 |
| --- | --- | --- |
| `statusCode` | `number` | 主文档 HTTP 响应状态码；加载 `file:`、`data:`、`loadHTMLString` 等非 HTTP 内容时为 `-1` |

## 示例

```js
web.addEventListener('commit', (e) => {
  console.log('status:', e.statusCode, 'url:', web.URL);
});
```

## 对应的 iOS API

`WKNavigationDelegate.webView(_:didCommit:)`、`NSHTTPURLResponse.statusCode`。

## 参见

- [`WKWebView`](wk-web-view.md)
