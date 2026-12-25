---
type: reference
web: Response.blob()
---

# `Response`：`blob()` 方法

**`blob()`** 方法读出全部响应内容，得到一个 [`Blob`](../blob.md)。内容不进入 JS 的内存。

## 语法

```
blob()
```

### 参数

无。

### 返回值

`Promise`。内容全部下载完之后完成，得到 [`Blob`](../blob.md)。

- `Blob` 的 [`type`](../blob/type.md) 是响应头 `Content-Type` 里的类型：去掉空白和不需要的引号，同名的参数只留第一个，再整个转成小写。比如 `Text/Plain; Charset="UTF-8"` 得到 `'text/plain;charset=utf-8'`。没有 `Content-Type`，或者它认不出来（比如 `nonsense`）时是空串。
- 自己创建的 `Response` 也一样：`new Response('hello')` 的 `Content-Type` 是 `text/plain;charset=UTF-8`，得到的 `type` 是 `'text/plain;charset=utf-8'`；写了 `Content-Type` 的，照写的那个，不照内容本身的类型。
- 没有内容的响应得到 `size` 为 0 的 `Blob`。

### 异常

返回的 `Promise` 在这些情况下被拒绝：

**`TypeError`**

- 内容已经读过：`Body has already been read`。
- [`body`](body.md) 上有读取器：`Body is locked: response.body has a reader`。
- 下载中途网络中断：`message` 以 `Network request failed: ` 开头。

**[`DOMException`](../dom-exception.md)，`name` 是 `'AbortError'`**

下载中途请求被取消，或者 `AbortSignal.timeout()` 到了时间。

**`RangeError`**

内存放不下：`message` 以 `out of memory` 开头。

## 说明

文件和图片用它读。拿到的 `Blob` 直接交给 [`AImageDecoder`](../a-image-decoder.md) 的 `decodeBitmap()` 或 `decodeDrawable()` 解码成图片，或者交给 [`application.fileSystem`](../file-system.md) 的 `writeBytes()` 写进文件。内容从下载到交出去都不进入 JS 的内存；下载期间整个内容仍然在 App 的内存里。

## 示例

```js
async function main() {
  const res = await fetch('https://httpbin.org/image/png');
  const blob = await res.blob();
  const bitmap = await AImageDecoder.decodeBitmap(blob);
  console.log(blob.size, bitmap.width, bitmap.height);
}
main();
```

**结果**：输出图片的字节数和它的宽、高（px）。内容不是图片时，`decodeBitmap()` 返回的 `Promise` 以一个 `name` 是 `'DecodeException'` 的 `Error` 被拒绝。

## 和 Web 的差别

和 Web 相同。

## 参见

- [`Blob`](../blob.md)
- [`arrayBuffer()`](arraybuffer.md)
- [四种读法怎么选](../response.md#四种读法怎么选)
