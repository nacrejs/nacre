---
type: reference
native: NSHTTPCookie
---

# `NSHTTPCookie`

**`NSHTTPCookie`** represents a native HTTP cookie read from or written to a [`WKHTTPCookieStore`](wk-http-cookie-store.md).

**Inheritance**: `EventTarget` → `NSObject` → `NSHTTPCookie`

## Constructor

```js
new NSHTTPCookie(properties)
```

`properties` is an object (`NSHTTPCookieProperties`):

| Field | Required | Description |
| --- | --- | --- |
| `name` | Yes | Cookie name |
| `value` | Yes | Cookie value |
| `domain` | No | Domain (required with `path` if `originURL` is omitted) |
| `path` | No | Path, such as `'/'` |
| `originURL` | No | Origin URL (string or [`URL`](url.md)) |
| `secure` | No | Boolean indicating HTTPS-only delivery |
| `expiresDate` | No | Expiration time (`Date`) |
| `sameSitePolicy` | No | `'strict'` or `'lax'` |

Missing required fields or invalid values that Foundation rejects throw `TypeError`.

## Instance properties

All properties are read-only:

| Property | Type | Description |
| --- | --- | --- |
| `name` | `string` | Cookie name |
| `value` | `string` | Cookie value |
| `domain` | `string` | Cookie domain |
| `path` | `string` | Cookie path |
| `isSessionOnly` | `boolean` | Whether the cookie expires at the end of the session |
| `isSecure` | `boolean` | Whether the cookie is sent only over HTTPS |
| `isHTTPOnly` | `boolean` | Whether the cookie is hidden from page `document.cookie` |
| `expiresDate` | `Date \| null` | Expiration date, or `null` for session cookies |
| `sameSitePolicy` | `'strict' \| 'lax' \| null` | SameSite policy |

## Examples

```js
const cookie = new NSHTTPCookie({
  name: 'sid',
  value: 'xyz',
  domain: 'example.com',
  path: '/',
  secure: true,
  expiresDate: new Date(Date.now() + 86400_000),
  sameSitePolicy: 'lax',
});
```

## Corresponding iOS API

`Foundation.NSHTTPCookie`.

## See also

- [`WKHTTPCookieStore`](wk-http-cookie-store.md)
- [Managing web page sign-in state](../guides/web-login.md)
