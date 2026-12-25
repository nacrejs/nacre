---
type: reference
web: Response.blob()
---

# `Response`: `blob()` method

The **`blob()`** method reads the whole response body and gives a [`Blob`](../blob.md). The content doesn't enter JS memory.

## Syntax

```
blob()
```

### Parameters

None.

### Return value

A `Promise` that fulfills with a [`Blob`](../blob.md) once the whole body has downloaded.

- The `Blob`'s [`type`](../blob/type.md) is the type in the `Content-Type` response header: whitespace and unneeded quotes are removed, only the first parameter of each name is kept, and then the whole value is lowercased. For example, `Text/Plain; Charset="UTF-8"` gives `'text/plain;charset=utf-8'`. It's the empty string when there is no `Content-Type` or it can't be parsed (such as `nonsense`).
- A `Response` you create yourself works the same way: the `Content-Type` of `new Response('hello')` is `text/plain;charset=UTF-8`, so the `type` is `'text/plain;charset=utf-8'`; when you write a `Content-Type`, the one you wrote is used, not the type of the body itself.
- A response without a body gives a `Blob` whose `size` is 0.

### Exceptions

The returned `Promise` rejects in these cases:

**`TypeError`**

- The body has already been read: `Body has already been read`.
- [`body`](body.md) has a reader: `Body is locked: response.body has a reader`.
- The network drops mid-download: `message` starts with `Network request failed: `.

**A [`DOMException`](../dom-exception.md) whose `name` is `'AbortError'`**

The request is canceled mid-download, or `AbortSignal.timeout()` runs out.

**`RangeError`**

There isn't enough memory: `message` starts with `out of memory`.

## Description

Use it to read files and images. Pass the resulting `Blob` straight to `decodeBitmap()` or `decodeDrawable()` of [`AImageDecoder`](../a-image-decoder.md) to decode it into an image, or to `writeBytes()` of [`application.fileSystem`](../file-system.md) to write it to a file. From download to handoff, the content never enters JS memory; during the download the whole content is still in the app's memory.

## Examples

```js
async function main() {
  const res = await fetch('https://httpbin.org/image/png');
  const blob = await res.blob();
  const bitmap = await AImageDecoder.decodeBitmap(blob);
  console.log(blob.size, bitmap.width, bitmap.height);
}
main();
```

**Result**: It prints the image's byte count and its width and height (px). When the content isn't an image, the `Promise` returned by `decodeBitmap()` rejects with an `Error` whose `name` is `'DecodeException'`.

## Differences from the web

Same as the web.

## See also

- [`Blob`](../blob.md)
- [`arrayBuffer()`](arraybuffer.md)
- [Choosing among the four ways to read](../response.md#choosing-among-the-four-ways-to-read)
