---
type: reference
native: "android.graphics.ImageDecoder#isMimeTypeSupported"
---

# `AImageDecoder.isMimeTypeSupported()` 静态方法

**`AImageDecoder.isMimeTypeSupported()`** 静态方法返回某种图片类型能不能用 [`AImageDecoder`](../a-image-decoder.md) 解码。

## 语法

```
AImageDecoder.isMimeTypeSupported(mimeType)
```

### 参数

**`mimeType`**

字符串，图片的 MIME 类型，比如 `'image/png'`、`'image/webp'`。别的类型的值按 `String()` 转成字符串，`null` 和 `undefined` 得到空字符串。

### 返回值

布尔值。能解码是 `true`，不能是 `false`。方法是同步的，直接返回结果，不是 `Promise`。

在 Pixel 6（Android 17）上，`'image/png'`、`'image/gif'`、`'image/webp'` 是 `true`，`'text/plain'` 是 `false`。别的类型能不能解码由手机决定，比如 `'image/heif'`。

### 异常

**`TypeError`**

一个参数都没传：`Failed to execute 'isMimeTypeSupported' on 'AImageDecoder': 1 argument required, but only 0 present.`

## 示例

```js
console.log(AImageDecoder.isMimeTypeSupported('image/webp'));
console.log(AImageDecoder.isMimeTypeSupported('text/plain'));
```

**结果**：控制台先输出 `true`，再输出 `false`。

```js
const res = await fetch('https://example.com/banner');
const type = res.headers.get('Content-Type') ?? '';
if (AImageDecoder.isMimeTypeSupported(type)) {
  const bitmap = await AImageDecoder.decodeBitmap(await res.blob());
  console.log(bitmap.width, bitmap.height);
}
```

**效果**：服务器返回的是能解码的图片时，解码并输出它的宽高；不是时跳过，不去解码。

## 对应的 Android API

`ImageDecoder.isMimeTypeSupported(String)`。

## 参见

- [`AImageDecoder.decodeHeader()`](decodeheader.md)：读一张图的 `mimeType`
- [`AImageDecoder`](../a-image-decoder.md)
