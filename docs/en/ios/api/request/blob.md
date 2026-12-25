---
type: reference
web: Request.blob()
---

# `Request`: `blob()` method

The **`blob()`** method reads the body given at construction and returns it as a [`Blob`](../blob.md).

## Syntax

```
blob()
```

### Parameters

None.

### Return value

A `Promise` that fulfills with a [`Blob`](../blob.md). When there's no body, it's a `Blob` whose `size` is 0. The `Blob`'s [`type`](../blob/type.md) is the type in the request's `Content-Type`, converted by the same rules as [`blob()` of `Response`](../response/blob.md): a string body gives `'text/plain;charset=utf-8'`.

### Exceptions

The returned `Promise` rejects when the body has already been read:

**`TypeError`**

`Body has already been read`.

## Examples

```js
async function main() {
  const req = new Request('https://httpbin.org/post', { method: 'POST', body: 'hello' });
  const blob = await req.blob();
  console.log(blob.size);
}
main();
```

**Result**: Prints `5`.

## Differences from the web

Same as the web.

## See also

- [`Blob`](../blob.md)
- [`blob()` of `Response`](../response/blob.md)
