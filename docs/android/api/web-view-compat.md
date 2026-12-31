---
type: reference
native: androidx.webkit.WebViewCompat
---

# `WebViewCompat`、`WebViewFeature` 与 `ScriptHandler`

用于检查系统 WebView 扩展能力并向 [`WebView`](web-view.md) 注册在文档脚本执行前运行的初始化脚本（document-start JavaScript）。

**继承关系**：没有父类。

## 静态方法

| 方法 | 说明 |
| --- | --- |
| `WebViewFeature.isFeatureSupported(feature)` | 检查设备上的 WebView 是否支持指定特性（如 `'DOCUMENT_START_SCRIPT'`） |
| `WebViewCompat.addDocumentStartJavaScript(webView, script, allowedOriginRules)` | 注册文档起点脚本，返回 [`ScriptHandler`](#scripthandler)；在页面任何脚本执行前注入 |

## `ScriptHandler`

| 方法 | 说明 |
| --- | --- |
| `remove()` | 注销此前通过 `addDocumentStartJavaScript()` 注册的脚本 |

## 示例

```js
if (WebViewFeature.isFeatureSupported('DOCUMENT_START_SCRIPT')) {
  const handle = WebViewCompat.addDocumentStartJavaScript(
    webView,
    'window.__bridgeReady = true;',
    ['https://example.com'],
  );
  // 不需要时移除：
  // handle.remove();
}
```

## 对应的 Android API

`androidx.webkit.WebViewCompat`、`androidx.webkit.WebViewFeature`、`androidx.webkit.ScriptHandler`。

## 参见

- [`WebView`](web-view.md)
- [显示网页](../guides/web-pages.md)
