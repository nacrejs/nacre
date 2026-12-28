# Managing a web page's sign-in state

This guide explains how to manage [`WebView`](../api/web-view.md) sign-in state with Android's native [`CookieManager`](../api/cookie-manager.md) and [`WebStorage`](../api/web-storage.md): setting cookies before loading a page, reading cookies after login, and clearing cookies and origin storage on sign-out.

## Recommended practices

- **Set sign-in cookies before calling `loadUrl()`.** Wait for `setCookie()`'s callback so the very first request carries the session cookie.
- **Call `flush()` to persist in-memory cookie updates immediately.**
- **Clear both cookies and Web Storage on sign-out.** Deleting cookies alone leaves data in `localStorage` and IndexedDB intact.

## Writing and reading cookies

```js
const cm = CookieManager.getInstance();
cm.setAcceptCookie(true);
cm.setAcceptThirdPartyCookies(web, false);

cm.setCookie('https://my.app/', 'token=abc123; Path=/; Secure; HttpOnly', (accepted) => {
  if (!accepted) return;
  cm.flush();
  web.loadUrl('https://my.app/');
});
```

Read cookies after navigation finishes:

```js
web.addEventListener('pagefinished', (ev) => {
  const header = CookieManager.getInstance().getCookie(ev.url);
  console.log('cookies:', header);
});
```

## Signing out and clearing site data

```js
const cm = CookieManager.getInstance();
cm.removeAllCookies(() => {
  cm.flush();
  WebStorage.getInstance().deleteOrigin('https://my.app');
  web.clearCache(true);
  web.clearHistory();
  web.reload();
});
```
