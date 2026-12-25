# Managing web page sign-in state

This guide shows how to manage [`WKWebView`](../api/wk-web-view.md) sign-in state using [`WKWebsiteDataStore`](../api/wk-website-data-store.md), [`WKHTTPCookieStore`](../api/wk-http-cookie-store.md), and [`NSHTTPCookie`](../api/ns-http-cookie.md): pre-seeding cookies, reading stored cookies, observing changes, clearing site data on logout, and isolating storage per account or in private mode.

## Recommended practices

- **Set cookies before loading the page.** Write to `store.httpCookieStore` before calling `web.loadRequest()` so the first request carries the cookie.
- **Remove all website data on sign-out.** Call `store.removeDataOfTypes(WKWebsiteDataStore.allWebsiteDataTypes())` to clear cookies, `localStorage`, IndexedDB, and caches together.
- **Pick the right data store.** Use `WKWebsiteDataStore.defaultDataStore` for standard persistent storage, `WKWebsiteDataStore.nonPersistentDataStore()` for ephemeral in-memory storage, or `WKWebsiteDataStore.dataStoreForIdentifier(uuid)` for isolated persistent accounts.

## Setting and reading cookies

```js
const jar = WKWebsiteDataStore.defaultDataStore.httpCookieStore;
await jar.setCookie(new NSHTTPCookie({
  name: 'token',
  value: 'abc123',
  domain: 'example.com',
  path: '/',
  secure: true,
  expiresDate: new Date(Date.now() + 7 * 24 * 3600 * 1000),
}));

const cookies = await jar.getAllCookies();
console.log(cookies.map((c) => c.name + '=' + c.value));
```

## Observing changes and deleting cookies

```js
jar.addEventListener('change', () => {
  console.log('cookie store updated');
});

const list = await jar.getAllCookies();
for (const c of list) {
  if (c.name === 'token') await jar.deleteCookie(c);
}
```

## Isolating partitions and clearing data

Assign a separate `WKWebsiteDataStore` to `WKWebViewConfiguration.websiteDataStore`:

```js
const config = new WKWebViewConfiguration();
config.websiteDataStore = WKWebsiteDataStore.nonPersistentDataStore();
const privateWeb = new WKWebView(config);

// Or persistent per-account storage (requires a valid UUID string):
const accountConfig = new WKWebViewConfiguration();
accountConfig.websiteDataStore = WKWebsiteDataStore.dataStoreForIdentifier(
  '11111111-2222-4333-8444-555555555555',
);
const accountWeb = new WKWebView(accountConfig);

// Clear all site data on logout:
await accountWeb.configuration.websiteDataStore.removeDataOfTypes(
  WKWebsiteDataStore.allWebsiteDataTypes(),
  { modifiedSince: new Date(0) },
);
accountWeb.reload();
```
