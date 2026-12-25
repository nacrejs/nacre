---
type: reference
native: WKNavigationFailEvent
---

# `WKNavigationFailEvent`

**`WKNavigationFailEvent`** 表示 [`WKWebView`](wk-web-view.md) 加载网页在临时阶段或已提交阶段失败时派发的 [`fail`](wk-web-view.md#事件) 事件。

**继承关系**：[`Event`](event.md) → `WKNavigationFailEvent`

## 构造函数

```js
new WKNavigationFailEvent(type, init?)
```

## 实例属性

还继承 [`Event`](event.md) 的属性。以下属性均为只读：

| 属性 | 类型 | 说明 |
| --- | --- | --- |
| `errorCode` | `number` | 系统 `NSError.code`（比如取消加载时为 `-999`） |
| `errorDescription` | `string` | 系统给出的失败描述（`NSError.localizedDescription`） |
| `url` | `string` | 失败请求对应的地址（无可用信息时为空串） |

## 示例

```js
web.addEventListener('fail', (e) => {
  console.log('load failed:', e.errorCode, e.errorDescription, e.url);
});
```

## 对应的 iOS API

`WKNavigationDelegate` 的 `webView(_:didFailProvisionalNavigation:withError:)` 与 `webView(_:didFail:withError:)`。

## 参见

- [`WKWebView`](wk-web-view.md)
- [`NSError`](ns-error.md)
