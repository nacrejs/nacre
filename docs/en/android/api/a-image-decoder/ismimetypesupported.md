---
type: reference
native: "android.graphics.ImageDecoder#isMimeTypeSupported"
---

# `AImageDecoder.isMimeTypeSupported()` static method

The **`AImageDecoder.isMimeTypeSupported()`** static method returns whether an image type can be decoded with [`AImageDecoder`](../a-image-decoder.md).

## Syntax

```
AImageDecoder.isMimeTypeSupported(mimeType)
```

### Parameters

**`mimeType`**

A string, the image's MIME type, for example `'image/png'`, `'image/webp'`. Values of other types are converted to a string with `String()`, and `null` and `undefined` give an empty string.

### Return value

A boolean. `true` if it can be decoded, `false` if not. The method is synchronous and returns the result directly, not a `Promise`.

On a Pixel 6 (Android 17), `'image/png'`, `'image/gif'` and `'image/webp'` are `true`, and `'text/plain'` is `false`. Whether other types can be decoded is up to the phone, for example `'image/heif'`.

### Exceptions

**`TypeError`**

No argument passed: `Failed to execute 'isMimeTypeSupported' on 'AImageDecoder': 1 argument required, but only 0 present.`

## Examples

```js
console.log(AImageDecoder.isMimeTypeSupported('image/webp'));
console.log(AImageDecoder.isMimeTypeSupported('text/plain'));
```

**Result**: The console first prints `true`, then `false`.

```js
const res = await fetch('https://example.com/banner');
const type = res.headers.get('Content-Type') ?? '';
if (AImageDecoder.isMimeTypeSupported(type)) {
  const bitmap = await AImageDecoder.decodeBitmap(await res.blob());
  console.log(bitmap.width, bitmap.height);
}
```

**Effect**: When the server returns an image that can be decoded, it is decoded and its width and height are printed; when not, it is skipped and not decoded.

## Corresponding Android API

`ImageDecoder.isMimeTypeSupported(String)`.

## See also

- [`AImageDecoder.decodeHeader()`](decodeheader.md): reads an image's `mimeType`
- [`AImageDecoder`](../a-image-decoder.md)
