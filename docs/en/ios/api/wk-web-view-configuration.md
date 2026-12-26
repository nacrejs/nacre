---
type: reference
native: WKWebViewConfiguration
---

# `WKWebViewConfiguration`

**`WKWebViewConfiguration`** holds configuration passed when creating a [`WKWebView`](wk-web-view.md): user scripts and message handlers, the website data store, and default webpage preferences.

WebKit copies or reads the configuration when `new WKWebView(configuration)` runs; mutating configuration properties afterward may not affect an already-created web view.

**Inheritance**: `EventTarget` → `NSObject` → `WKWebViewConfiguration`

## Constructor

```js
new WKWebViewConfiguration()
```

Creates an instance with default settings.

## Instance properties

| Property | Description |
| --- | --- |
| `userContentController` | [`WKUserContentController`](wk-user-content-controller.md) for injecting [`WKUserScript`](wk-user-script.md) and receiving `webkit.messageHandlers` messages |
| `websiteDataStore` | [`WKWebsiteDataStore`](wk-website-data-store.md) controlling where cookies and site storage live |
| `defaultWebpagePreferences` | [`WKWebpagePreferences`](wk-webpage-preferences.md) (or `null`) controlling default page behavior such as allowing web content JavaScript |

## Examples

```js
const cfg = new WKWebViewConfiguration();
cfg.websiteDataStore = WKWebsiteDataStore.nonPersistentDataStore();

const prefs = new WKWebpagePreferences();
prefs.allowsContentJavaScript = false;
cfg.defaultWebpagePreferences = prefs;

const web = new WKWebView(cfg);
```

## Corresponding iOS API

`WebKit.WKWebViewConfiguration`.

## See also

- [`WKWebView`](wk-web-view.md)
- [`WKUserContentController`](wk-user-content-controller.md)
- [`WKWebsiteDataStore`](wk-website-data-store.md)
- [`WKWebpagePreferences`](wk-webpage-preferences.md)
