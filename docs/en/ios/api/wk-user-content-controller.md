---
type: reference
native: WKUserContentController
---

# `WKUserContentController`

**`WKUserContentController`** manages user scripts ([`WKUserScript`](wk-user-script.md)) injected into web pages and native message handlers (`window.webkit.messageHandlers`) called by web pages.

For passing messages between a web page and the app, see [Messaging between a web page and the app](../guides/web-page-messaging.md).

**Inheritance**: `EventTarget` → `NSObject` → `WKUserContentController`

## Constructor

```js
new WKUserContentController()
```

Creates a controller to assign to [`WKWebViewConfiguration.userContentController`](wk-web-view-configuration.md) before creating a `WKWebView`, or read an existing web view's `web.configuration.userContentController`.

## Instance properties

| Property | Description |
| --- | --- |
| `userScripts` <small>read-only</small> | Array of registered [`WKUserScript`](wk-user-script.md) instances |

## Instance methods

| Method | Description |
| --- | --- |
| `addUserScript(userScript)` | Registers a user script for injection |
| `removeAllUserScripts()` | Removes all registered user scripts |
| `addScriptMessageHandler(name)` | Registers handler `name`, exposing `window.webkit.messageHandlers[name].postMessage(...)` to web pages; `name` cannot be empty or already registered |
| `removeScriptMessageHandlerForName(name)` | Unregisters the named handler |
| `removeAllScriptMessageHandlers()` | Unregisters all handlers |

## Events

| Event | Event class | When it fires |
| --- | --- | --- |
| `scriptmessage` | [`WKScriptMessageEvent`](wk-script-message-event.md) | Fires when a web page sends a message via `postMessage()` on a registered handler |

## Examples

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

## Corresponding iOS API

`WebKit.WKUserContentController`, `WKScriptMessageHandler`.

## See also

- [`WKUserScript`](wk-user-script.md)
- [`WKScriptMessageEvent`](wk-script-message-event.md)
- [Messaging between a web page and the app](../guides/web-page-messaging.md)
