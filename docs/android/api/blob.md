---
type: reference
web: Blob
---

# `Blob`

**`Blob`** 表示一块不可修改的二进制数据。它的内容不放在 JS 的内存里，JS 这边只有 [`size`](blob/size.md) 和 [`type`](blob/type.md)。需要读内容时调用它的方法。

`Blob` 从这几处来：[`res.blob()`](response/blob.md) 得到下载的内容，[`new Blob(parts)`](blob/constructor.md) 用手头的字符串或字节创建，[`bitmap.compress()`](bitmap.md) 把图片编码成文件，[`contentResolver.read()`](content-resolver/read.md) 按 `content://` 这类地址读别的 App 交来的内容。

`Blob` 可以交给这些 API：[`fetch()`](fetch.md) 当请求体发送，[`WebSocket`](websocket.md) 的 `send()` 当二进制消息发送，[`AImageDecoder`](a-image-decoder.md) 的 `decodeHeader()`、`decodeBitmap()`、`decodeDrawable()` 解码图片，[`application.fileSystem`](file-system.md) 的 `writeBytes()` 写进文件。

**继承关系**：`Blob` 不继承其他类。

## 构造函数

[`Blob()`](blob/constructor.md)

把字符串和字节拼成一个 `Blob`。

## 实例属性

| 属性 | 说明 |
| --- | --- |
| [`size`](blob/size.md) <small>只读</small> | 字节数 |
| [`type`](blob/type.md) <small>只读</small> | 内容的类型，比如 `'image/png'` |

## 实例方法

读内容的三个方法可以调用任意多次，没有「只能读一次」的限制。

| 方法 | 说明 |
| --- | --- |
| [`arrayBuffer()`](blob/arraybuffer.md) | 得到内容的一份 `ArrayBuffer` 拷贝 |
| [`text()`](blob/text.md) | 按 UTF-8 解码成字符串 |
| [`stream()`](blob/stream.md) | 得到一个流，一块一块地读 |
| [`slice()`](blob/slice.md) | 取其中一段字节，得到一个新的 `Blob` |

## 示例

```js
async function main() {
  const blob = new Blob(['前缀-', '后缀'], { type: 'text/plain' });
  console.log(blob.size, blob.type);
  console.log(await blob.text());
}
main();
```

**结果**：输出 `13 text/plain` 和 `前缀-后缀`。`size` 是 UTF-8 编码后的字节数，一个汉字占 3 个字节。

## 和 Web 的差别

- `parts` 的元素不能是 `Blob`，`new Blob([blob])` 抛 `TypeError`。
- 没有 `bytes()`。没有 `File`。

## 参见

- [`Response` 的 `blob()`](response/blob.md)：把下载的内容读成 `Blob`
- [`AImageDecoder`](a-image-decoder.md)：把 `Blob` 解码成图片
- [`FileSystem`](file-system.md)：把 `Blob` 写进文件
