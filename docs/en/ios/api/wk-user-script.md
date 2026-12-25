---
type: reference
native: WKUserScript
---

# `WKUserScript`

**`WKUserScript`** represents a JavaScript snippet automatically injected by WebKit when a web page loads, registered via [`WKUserContentController.addUserScript()`](wk-user-content-controller.md).

**Inheritance**: `EventTarget` → `NSObject` → `WKUserScript`

## Constructor

```js
new WKUserScript(source, options)
```

- `source`: JavaScript source string to inject into the page.
- `options`:
  - `injectionTime`: `'atDocumentStart'` (after document creation, before page scripts run) or `'atDocumentEnd'` (after document parsing finishes). Any other value throws `TypeError`.
  - `forMainFrameOnly`: Boolean. `true` injects only in the main frame; `false` injects in subframes too.

## Instance properties

| Property | Description |
| --- | --- |
| `source` <small>read-only</small> | Injected script source string |
| `injectionTime` <small>read-only</small> | Injection timing (`'atDocumentStart'` or `'atDocumentEnd'`) |
| `isForMainFrameOnly` <small>read-only</small> | Whether injection is restricted to the main frame |

## Examples

```js
const script = new WKUserScript('window.__appTag = "v1";', {
  injectionTime: 'atDocumentStart',
  forMainFrameOnly: true,
});
```

## Corresponding iOS API

`WebKit.WKUserScript`.

## See also

- [`WKUserContentController`](wk-user-content-controller.md)
- [Messaging between a web page and the app](../guides/web-page-messaging.md)
