---
type: reference
native: "android.content.Intent#getData"
---

# `OpenURLEvent`: `url` property

The read-only **`url`** property is the full address of the link that opened this app, as is, for example `'myapp://orders/42?ref=mail'`.

## Value

A string.

- Read-only. Assigning to it throws `TypeError`.
- It is the address the system gave, as is; the runtime doesn't parse or rewrite it. To take it apart, use [`new URL(e.url)`](../url.md).
- The scheme is one of those declared in `urlSchemes` in the project's `nacre.config.json`; see [Configure the app](../../guides/project-config.md).
- The address is external input. Any app can build an address that uses this app's scheme to open this app, so its content can't be trusted directly; see the guide [Handle links that open the app](../../guides/open-links.md).

## Examples

```js
application.addEventListener('openurl', (e) => {
  const url = new URL(e.url);
  console.log(url.hostname, url.pathname, url.searchParams.get('ref'));
});
```

**Effect**: When the app is opened by `myapp://orders/42?ref=mail`, the console prints `orders /42 mail`.

## Corresponding Android API

The string form of `Intent.getData()` (`intent.getData().toString()`). JS gets a string, not a `Uri` object.

## See also

- [`OpenURLEvent`](../open-url-event.md)
- [`URL`](../url.md)
- [Handle links that open the app](../../guides/open-links.md)
