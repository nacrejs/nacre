---
type: reference
native: WKNavigationCommitEvent
---

# `WKNavigationCommitEvent`

**`WKNavigationCommitEvent`** is dispatched for the [`commit`](wk-web-view.md#events) event when a [`WKWebView`](wk-web-view.md) begins receiving and committing main-frame content.

**Inheritance**: [`Event`](event.md) → `WKNavigationCommitEvent`

## Constructor

```js
new WKNavigationCommitEvent(type, init?)
```

## Instance properties

Also inherits properties from [`Event`](event.md). The property below is read-only:

| Property | Type | Description |
| --- | --- | --- |
| `statusCode` | `number` | HTTP status code of the main-frame response, or `-1` for non-HTTP loads such as `file:`, `data:`, or `loadHTMLString` |

## Examples

```js
web.addEventListener('commit', (e) => {
  console.log('status:', e.statusCode, 'url:', web.URL);
});
```

## Corresponding iOS API

`WKNavigationDelegate.webView(_:didCommit:)`, `NSHTTPURLResponse.statusCode`.

## See also

- [`WKWebView`](wk-web-view.md)
