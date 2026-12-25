---
type: reference
native: WKNavigationActionEvent
---

# `WKNavigationActionEvent`

**`WKNavigationActionEvent`** represents a main-frame navigation policy request ([`beforenavigate`](wk-web-view.md#events)) or a request to open a new web view ([`createwebview`](wk-web-view.md#events)).

**Inheritance**: [`Event`](event.md) → `WKNavigationActionEvent`

## Constructor

```js
new WKNavigationActionEvent(type, init?)
```

Usually constructed by the runtime when dispatching the event.

## Instance properties

Also inherits properties from [`Event`](event.md). All properties below are read-only:

| Property | Type | Description |
| --- | --- | --- |
| `url` | `string` | Target URL string |
| `isMainFrame` | `boolean` | Whether the navigation targets or originates from the main frame |
| `navigationType` | `'linkActivated' \| 'formSubmitted' \| 'backForward' \| 'reload' \| 'formResubmitted' \| 'other'` | Action that triggered the navigation (`WKNavigationType`) |

For `beforenavigate`, `cancelable` is `true` and calling `event.preventDefault()` replies with `WKNavigationActionPolicyCancel` to block the navigation; for `createwebview`, `cancelable` is `false`.

## Examples

```js
web.addEventListener('beforenavigate', (e) => {
  if (e.url.startsWith('https://blocked.example/')) {
    e.preventDefault();
  }
});
```

## Corresponding iOS API

`WebKit.WKNavigationAction`, `WebKit.WKNavigationType`.

## See also

- [`WKWebView`](wk-web-view.md)
- [Displaying web pages](../guides/web-pages.md)
