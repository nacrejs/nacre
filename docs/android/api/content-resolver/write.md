---
type: reference
native: "android.content.ContentResolver#openOutputStream"
---

# `ContentResolver`：`write()` 方法

**`write()`** 方法在后台把一段字节写成一个地址上的内容，比如系统媒体库里一个文件的内容。

## 语法

```
write(uri, data)
write(uri, data, options)
```

### 参数

**`uri`**

要写的地址，字符串，通常是 [`insert()`](insert.md) 兑现的记录地址。先按字符串转换（`String()`）。

**`data`**

要写的字节：一个 [`Blob`](../blob.md)、一个 `ArrayBuffer`，或者一个 `ArrayBuffer` 的视图（`Uint8Array` 这类类型化数组、`DataView`）。传 `ArrayBuffer` 或视图时，字节在调用的那一刻复制下来，之后再改它，不影响写进去的内容。

**`options`** <small>可选</small>

一个对象。不传、传 `null` 或 `undefined` 时，成员都取默认值。

**`options.append`** <small>可选</small>

是否接在原有内容的后面写，布尔值，按 `Boolean()` 转换。

- `false`：先清空原有的内容，再写。默认值。
- `true`：原有的内容不动，接在后面写。

### 返回值

`Promise<undefined>`，写完之后兑现。

- 写在后台的线程上进行，期间界面照常响应。
- 和 `insert()`、`update()`、`delete()` 一起，按调用的先后一个接一个执行：先调的写完了，后调的才开始。

写不了时 `Promise` 被拒绝，拒绝的值是一个 [`DOMException`](../dom-exception.md)：

| `name` | 什么时候 | `message` |
| --- | --- | --- |
| `'NotAllowedError'` | 保管内容的 App 不让这个 App 写，比如照片选择器选回来的地址只能读 | `write: this App may not do this: <地址>` |
| `'NotFoundError'` | 地址上什么都没有，比如没有这个地址指的 App | `write: there is nothing at this address: <地址>` |
| `'QuotaExceededError'` | 手机的存储空间满了 | `write: no space left on the device: <地址>` |
| `'OperationError'` | 别的原因 | `write: the provider refused: <地址>` |

`cause` 是一个 `Error`：`cause.name` 是 Java 抛的异常的类名，`NotFoundError` 时是 `'FileNotFoundException'`，`NotAllowedError` 时是 `'SecurityException'`；`cause.message` 是 Java 给的说明。

内存不够时，以 `RangeError` 被拒绝：`out of memory: …`。

### 异常

不当场抛。参数不对时，`Promise` 以 `TypeError` 被拒绝：

- 参数不到两个：`Failed to execute 'write' on 'ContentResolver': 2 arguments required, but only 1 present.`
- `data` 不是能写的类型：`Failed to execute 'write' on 'ContentResolver': data must be a Blob, an ArrayBuffer or an ArrayBufferView, got 42`（`got` 后面是传进来的值）
- `options` 不是对象：`Failed to execute 'write' on 'ContentResolver': options must be an object, got true`

## 说明

- 往系统的媒体库里存文件时，先用 `insert()` 加一条 [`IS_PENDING`](../media-store/mediacolumns.md) 是 1 的记录，`write()` 完之后用 [`update()`](update.md) 把它改成 0。写的过程中别的 App 看不到这个文件。
- 写到一半失败了，用 [`delete()`](delete.md) 删掉这条记录，不要留下一个内容不全的文件。

## 示例

### 把一张图片的内容写进相册

```js
async function saveGreenSquare() {
  const bitmap = Bitmap.createBitmap({ width: 64, height: 64 });
  bitmap.eraseColor('#00ff00');
  const png = await bitmap.compress({ format: 'png' });

  const resolver = application.contentResolver;
  const columns = MediaStore.MediaColumns;
  const uri = await resolver.insert(MediaStore.Images.Media.getContentUri(MediaStore.VOLUME_EXTERNAL_PRIMARY), {
    [columns.DISPLAY_NAME]: 'green-square.png',
    [columns.MIME_TYPE]: 'image/png',
    [columns.IS_PENDING]: 1,
  });
  if (uri === null) return;
  try {
    await resolver.write(uri, png);
  } catch (err) {
    await resolver.delete(uri);
    throw err;
  }
  await resolver.update(uri, { [columns.IS_PENDING]: 0 });
  const back = await resolver.read(uri);
  console.log(back.size === png.size);
}
saveGreenSquare();
```

**结果**：控制台输出 `true`：读回来的字节数和写进去的一样。

### 分两段写

内容分几段到手时，第一段不带 `append`，后面的带 `append: true`。

```js
async function writeInTwoParts() {
  const bitmap = Bitmap.createBitmap({ width: 64, height: 64 });
  const bytes = new Uint8Array(await (await bitmap.compress({ format: 'png' })).arrayBuffer());
  const half = Math.floor(bytes.length / 2);

  const resolver = application.contentResolver;
  const columns = MediaStore.MediaColumns;
  const uri = await resolver.insert(MediaStore.Images.Media.getContentUri(MediaStore.VOLUME_EXTERNAL_PRIMARY), {
    [columns.DISPLAY_NAME]: 'two-parts.png',
    [columns.MIME_TYPE]: 'image/png',
    [columns.IS_PENDING]: 1,
  });
  if (uri === null) return;
  await resolver.write(uri, bytes.subarray(0, half));
  await resolver.write(uri, bytes.subarray(half), { append: true });
  await resolver.update(uri, { [columns.IS_PENDING]: 0 });
  const back = await resolver.read(uri);
  console.log(back.size === bytes.length);
}
writeInTwoParts();
```

**结果**：控制台输出 `true`。

## 对应的 Android API

`ContentResolver.openOutputStream(Uri, String mode)`，再往流里写、关掉流。`append` 是 `false` 时用 `"wt"` 打开（先清空），是 `true` 时用 `"wa"`（接在后面）。Java 在调用的线程上打开，给一个要自己写完、关掉的 `OutputStream`；这里一次写完，在后台进行。Java 抛的 `FileNotFoundException` 对应 `NotFoundError`，`SecurityException` 对应 `NotAllowedError`。

## 参见

- [`insert()`](insert.md)：先加一条记录，得到要写的地址
- [`read()`](read.md)：读出地址上的内容
- [让用户选照片，把图片存进相册](../../guides/photos.md)
- [`ContentResolver`](../content-resolver.md)
