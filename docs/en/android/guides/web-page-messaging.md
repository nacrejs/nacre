# Exchanging messages between a web page and the app

This guide shows how to establish two-way messaging between native JS and a web page using [`WebView.createWebMessageChannel()`](../api/web-view.md#instance-methods), [`WebMessage`](../api/web-message.md), and [`WebMessagePort`](../api/web-message-port.md).

For one-off evaluation or reading DOM state from native JS, use [`evaluateJavascript()`](../api/web-view.md#instance-methods) as described in [Displaying web pages](web-pages.md#evaluating-javascript-in-the-page).

## Recommended practices

- **Pass an explicit `targetOrigin` instead of a wildcard whenever possible.** `postWebMessage(message, targetOrigin)` delivers the message only if the active document matches that origin.
- **Validate payloads received on `port1`.** Treat `event.data` as untrusted input and parse/check types before acting on it.
- **Close ports when navigating away or tearing down the WebView.** Call `port.close()` to release native resources promptly.

## Setting up a two-way message channel

Create a channel pair `[port1, port2]`, transfer `port2` to the page after `pagefinished`, listen for `message` events on `port1`, and reply via `port1.postMessage()`:

```js
web.addEventListener('pagefinished', () => {
  const [port1, port2] = web.createWebMessageChannel();

  port1.addEventListener('message', (event) => {
    console.log('from page:', event.data);
    if (event.data === 'ping') {
      port1.postMessage(new WebMessage('pong'));
    }
  });

  web.postWebMessage(new WebMessage('init', [port2]), 'https://my.app');
});
```

On the web page side, receive the transferred port and exchange messages:

```html
<script>
  window.addEventListener('message', (ev) => {
    const port = ev.ports && ev.ports[0];
    if (!port) return;
    port.onmessage = (m) => {
      console.log('from app:', m.data);
    };
    port.postMessage('ping');
  });
</script>
```
