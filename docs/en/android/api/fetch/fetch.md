---
type: reference
web: fetch()
---

# `fetch()` function

The **`fetch()`** function sends an HTTP request and returns a `Promise`. The `Promise` fulfills with a [`Response`](../response.md) when the status code and response headers arrive.

## Syntax

```
fetch(input)
fetch(input, init)
```

### Parameters

**`input`**

The URL to request: a string, a [`URL`](../url.md), or a [`Request`](../request.md). It must be a full URL with a scheme and host, such as `https://api.example.com/items`. A relative URL like `'/api/items'` has no base URL to resolve against, and the `Promise` rejects with `TypeError`.

When it is a `Request`, the request uses its URL, method, headers, body, and `signal`. Fields given in `init` take precedence.

**`init`**

Request options, an object, optional. Omitted or `null` is treated as an empty object.

**`init.method`**

The request method, a string: `'GET'`, `'POST'`, `'PUT'`, `'DELETE'`, and so on. Defaults to `'GET'`. Lowercase is converted to uppercase.

**`init.headers`**

Request headers, a plain object or [`Headers`](../headers.md). No headers by default. Headers such as `Host`, `Cookie`, and `Origin` can all be set; no header is forbidden.

**`init.body`**

The request body. Defaults to `null`, meaning no body. It can be one of the values below; when no `Content-Type` header is given, a default is added based on the kind of `body`:

| `body` value | What is sent | Default `Content-Type` |
| --- | --- | --- |
| String | The text encoded as UTF-8 | `text/plain;charset=UTF-8` |
| [`Blob`](../blob.md) | The bytes in the `Blob` | The `Blob`'s `type`. Not added when `type` is the empty string |
| `ArrayBuffer`, typed array | Those bytes | Not added |
| [`URLSearchParams`](../url-search-params.md) | Its serialized string, like `a=1&b=2` | `application/x-www-form-urlencoded;charset=UTF-8` |
| Other values (numbers, booleans, plain objects) | The string from `String()`. A plain object becomes `[object Object]` | `text/plain;charset=UTF-8` |

- A `Content-Type` you write yourself isn't overridden by the default.
- In the "not added" cases in the table, the request carries no `Content-Type`. Write `Content-Type` yourself when sending binary data so that the server knows what the content is.

**`init.signal`**

An [`AbortSignal`](../abort-signal.md) or `null`, used to cancel the request. Defaults to `null`: the request can't be canceled.

When `input` is a `Request`: if `init` has no `signal`, the one the `Request` carries is used; if it has one, only the one in `init` is followed, and the one the `Request` carries no longer affects this request; `null` means this request can't be canceled.

### Return value

A `Promise` that fulfills with a [`Response`](../response.md). For when it fulfills, see [When it returns](#when-it-returns).

### Exceptions

`fetch()` itself doesn't throw; on error, the returned `Promise` rejects.

**`TypeError`**

- Can't connect, no network, the domain can't be resolved, or a timeout: `message` is `Network request failed: ` followed by a description. The description is only suitable for logging; don't base decisions on it.
- The URL isn't a full URL, or its scheme isn't `http:` or `https:`: `message` starts with `Invalid URL:`.
- `init.signal` is neither an `AbortSignal` nor `null`: `Request: signal must be an AbortSignal or null`.
- A header name contains invalid characters: `message` starts with `Invalid header name:`.
- A header value contains a line break or null character: `Header value cannot contain NUL, CR or LF`.

**A [`DOMException`](../dom-exception.md) whose `name` is `'AbortError'`**

The request is canceled while in progress, or `AbortSignal.timeout()` runs out: `code` is 20 and `message` is `The operation was aborted`. Timeouts and manual cancellation give the same exception; you can't tell which from the exception.

**`signal.reason`**

The `signal` given to `fetch()` (in `init`, or carried by the `Request`) was already aborted before the call: the `Promise` rejects with that `signal`'s `reason`.

## Description

### When a request counts as failed

A request can fail at two levels, with different behavior.

| | What happened | How `fetch()` behaves |
| --- | --- | --- |
| Network-level failure | No network, the domain can't be resolved, the server can't be reached, the request was canceled, the URL is invalid | The `Promise` rejects; the `await` throws |
| The server returned an error | The server received the request and returned a status code such as 404 or 500 | The `Promise` fulfills normally; [`res.ok`](../response/ok.md) is `false` |

When the server returns 404 or 500, `fetch()` doesn't throw. `try` / `catch` alone doesn't catch a 404, and checking `res.ok` alone doesn't catch a dropped network.

After the status code and headers arrive, the network can still drop. By then the `fetch()` `Promise` has already fulfilled, and the failure shows up when reading the body: the `Promise` returned by `res.json()`, `res.text()`, and the other methods rejects, with the same exceptions as above. When reading as it downloads with `res.body`, it is the `Promise` returned by [`read()`](../readable-stream-default-reader/read.md) that rejects.

### When it returns

`fetch()` returns when the status code and response headers arrive, without waiting for the body. The body may still be downloading then, and the methods that read the body don't complete until it has all downloaded. When the server sends the headers and the body only after a while, `fetch()` still returns when the headers arrive, and the step that reads the body waits until the body arrives.

If the request is canceled after `fetch()` returns, it is the step that reads the body that rejects, with an `AbortError`.

### Timeouts

A request fails when connecting, sending, or receiving makes no progress for 60 consecutive seconds; the request as a whole has no time limit. A request that times out rejects with a `TypeError`. For a shorter timeout, pass [`AbortSignal.timeout()`](../abort-signal/timeout.md) as `signal`.

### What requests carry automatically

- **Cookies**: none. `fetch()` doesn't save cookies the server writes with `Set-Cookie`, and doesn't send any cookies automatically. When the server requires a cookie, write it into the `Cookie` request header yourself. The cookies of a [`WebView`](../web-view.md) are managed by [`CookieManager`](../cookie-manager.md) and have nothing to do with `fetch()`.
- **Redirects**: when the server returns 301 or 302, the new URL is requested automatically, and `fetch()` gets the final response. Following can't be disabled; see [`redirected`](../response/redirected.md).
- **Caching**: there is no cache; every request goes to the server.

### Plain-text `http://` URLs

Only the hosts listed in `cleartextDomains` in `nacre.config.json` can be requested over plain-text `http://`; see [Configuring the app](../../guides/project-config.md#allowing-plain-text-http). Requesting a host that isn't listed rejects `fetch()` with a `TypeError`. To request a test server on your computer during development, see [Requesting a test server on this machine](../../guides/fetch.md#requesting-a-test-server-on-this-machine).

### Concurrent requests

At most 64 requests run at once, and at most 64 to the same server; the rest wait in a queue until earlier ones finish. On a Pixel 6 (Android 17), sending 10 requests at once took 1.1 to 1.3 times as long as a single request.

## Examples

### Sending a GET request

```js
async function main() {
  const res = await fetch('https://httpbin.org/get');
  const data = await res.json();
  console.log(res.status, data.url);
}
main();
```

**Result**: It prints `200 https://httpbin.org/get`.

### Sending JSON

```js
async function main() {
  const res = await fetch('https://httpbin.org/post', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ name: 'nacre', count: 3 }),
  });
  const echo = await res.json();
  console.log(echo.json.name);
}
main();
```

**Result**: It prints `nacre`. This test URL echoes back what it receives.

## Differences from the web

- `input` must be a full URL. There is no base URL to resolve against.
- `init.body` can't be `FormData` or `ReadableStream`.
- There is no `init.mode`, `init.credentials`, `init.cache`, or `init.redirect`; writing them has no effect.
- There is no CORS preflight or same-origin policy; any URL can be requested.
- All headers can be set, including `Host` and `Cookie`.
- Cancellation while in progress throws a new `DOMException` (whose `name` is `'AbortError'`), not `signal.reason`.
- After `AbortSignal.timeout()` runs out, it throws `AbortError`, not `TimeoutError`.

## See also

- [`Response`](../response.md): the response `fetch()` gets
- [`Request`](../request.md): preparing a request before sending it
- [`AbortController`](../abort-controller.md): canceling requests
- [Fetching data from the network](../../guides/fetch.md): patterns for common requests
