---
type: reference
native: androidx.webkit.WebViewCompat
---

# `WebViewCompat`, `WebViewFeature`, and `ScriptHandler`

Checks AndroidX WebView feature support and registers document-start JavaScript on a [`WebView`](web-view.md) before page scripts run.

**Inheritance**: none.

## Static methods

| Method | Description |
| --- | --- |
| `WebViewFeature.isFeatureSupported(feature)` | Checks whether the system WebView supports a feature such as `'DOCUMENT_START_SCRIPT'` |
| `WebViewCompat.addDocumentStartJavaScript(webView, script, allowedOriginRules)` | Registers a script executed at document creation for matching origin rules; returns [`ScriptHandler`](#scripthandler) |

## `ScriptHandler`

| Method | Description |
| --- | --- |
| `remove()` | Unregisters the script added via `addDocumentStartJavaScript()` |

## Examples

```js
if (WebViewFeature.isFeatureSupported('DOCUMENT_START_SCRIPT')) {
  const handle = WebViewCompat.addDocumentStartJavaScript(
    webView,
    'window.__bridgeReady = true;',
    ['https://example.com'],
  );
  // When no longer needed:
  // handle.remove();
}
```

## Corresponding Android API

`androidx.webkit.WebViewCompat`, `androidx.webkit.WebViewFeature`, `androidx.webkit.ScriptHandler`.

## See also

- [`WebView`](web-view.md)
- [Displaying web pages](../guides/web-pages.md)
