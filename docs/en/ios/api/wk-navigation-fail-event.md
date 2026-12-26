---
type: reference
native: WKNavigationFailEvent
---

# `WKNavigationFailEvent`

**`WKNavigationFailEvent`** is dispatched for the [`fail`](wk-web-view.md#events) event when a [`WKWebView`](wk-web-view.md) navigation fails during provisional load or after commit.

**Inheritance**: [`Event`](event.md) → `WKNavigationFailEvent`

## Constructor

```js
new WKNavigationFailEvent(type, init?)
```

## Instance properties

Also inherits properties from [`Event`](event.md). All properties below are read-only:

| Property | Type | Description |
| --- | --- | --- |
| `errorCode` | `number` | Native `NSError.code` (for example `-999` when canceled) |
| `errorDescription` | `string` | System error description (`NSError.localizedDescription`) |
| `url` | `string` | Failing URL string (empty string if unavailable) |

## Examples

```js
web.addEventListener('fail', (e) => {
  console.log('load failed:', e.errorCode, e.errorDescription, e.url);
});
```

## Corresponding iOS API

`WKNavigationDelegate` methods `webView(_:didFailProvisionalNavigation:withError:)` and `webView(_:didFail:withError:)`.

## See also

- [`WKWebView`](wk-web-view.md)
- [`NSError`](ns-error.md)
