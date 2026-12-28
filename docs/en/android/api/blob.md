---
type: reference
web: Blob
---

# `Blob`

**`Blob`** represents an immutable chunk of binary data. Its contents aren't held in JS memory; the JS side has only [`size`](blob/size.md) and [`type`](blob/type.md). Call its methods when you need to read the contents.

A `Blob` comes from one of these places: [`res.blob()`](response/blob.md) gives downloaded content, [`new Blob(parts)`](blob/constructor.md) creates one from strings or bytes you have, [`bitmap.compress()`](bitmap.md) encodes an image into a file, and [`contentResolver.read()`](content-resolver/read.md) reads content another App hands over by an address such as `content://`.

A `Blob` can be passed to these APIs: [`fetch()`](fetch.md) to send as a request body, `send()` of [`WebSocket`](websocket.md) to send as a binary message, `decodeHeader()`, `decodeBitmap()`, and `decodeDrawable()` of [`AImageDecoder`](a-image-decoder.md) to decode an image, and `writeBytes()` of [`application.fileSystem`](file-system.md) to write to a file.

**Inheritance**: `Blob` doesn't inherit from any other class.

## Constructor

[`Blob()`](blob/constructor.md)

Concatenates strings and bytes into a `Blob`.

## Instance properties

| Property | Description |
| --- | --- |
| [`size`](blob/size.md) <small>read-only</small> | The number of bytes |
| [`type`](blob/type.md) <small>read-only</small> | The content type, such as `'image/png'` |

## Instance methods

The three methods that read the contents can be called any number of times; there's no "read only once" restriction.

| Method | Description |
| --- | --- |
| [`arrayBuffer()`](blob/arraybuffer.md) | Gets a copy of the contents as an `ArrayBuffer` |
| [`text()`](blob/text.md) | Decodes the contents as UTF-8 into a string |
| [`stream()`](blob/stream.md) | Gets a stream that reads the contents one chunk at a time |
| [`slice()`](blob/slice.md) | Takes a range of bytes as a new `Blob` |

## Examples

```js
async function main() {
  const blob = new Blob(['前缀-', '后缀'], { type: 'text/plain' });
  console.log(blob.size, blob.type);
  console.log(await blob.text());
}
main();
```

**Result**: prints `13 text/plain` and `前缀-后缀`. `size` is the number of bytes after UTF-8 encoding; each Chinese character takes 3 bytes.

## Differences from the web

- Elements of `parts` can't be `Blob`s; `new Blob([blob])` throws `TypeError`.
- There's no `bytes()`. There's no `File`.

## See also

- [`blob()` of `Response`](response/blob.md): reading downloaded content as a `Blob`
- [`AImageDecoder`](a-image-decoder.md): decoding a `Blob` into an image
- [`FileSystem`](file-system.md): writing a `Blob` to a file
