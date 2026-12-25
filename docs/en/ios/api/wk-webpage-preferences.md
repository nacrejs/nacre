---
type: reference
native: WKWebpagePreferences
---

# `WKWebpagePreferences`

**`WKWebpagePreferences`** represents default content preferences used when loading web pages, assigned through [`WKWebViewConfiguration.defaultWebpagePreferences`](wk-web-view-configuration.md).

**Inheritance**: `EventTarget` → `NSObject` → `WKWebpagePreferences`

## Constructor

```js
new WKWebpagePreferences()
```

Creates a default preferences instance.

## Instance properties

| Property | Description |
| --- | --- |
| `allowsContentJavaScript` | Boolean, defaults to `true`. Setting `false` disables scripts inside loaded web content while App-initiated [`evaluateJavaScript()`](wk-web-view.md) calls continue to work |

## Examples

```js
const prefs = new WKWebpagePreferences();
prefs.allowsContentJavaScript = false;

const cfg = new WKWebViewConfiguration();
cfg.defaultWebpagePreferences = prefs;
const web = new WKWebView(cfg);
```

## Corresponding iOS API

`WebKit.WKWebpagePreferences`.

## See also

- [`WKWebViewConfiguration`](wk-web-view-configuration.md)
- [`WKWebView`](wk-web-view.md)
