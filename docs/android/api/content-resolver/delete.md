---
type: reference
native: "android.content.ContentResolver#delete"
---

# `ContentResolver`：`delete()` 方法

**`delete()`** 方法在后台删掉一条记录，兑现成删了几条记录。删的是记录连同它的内容：删掉系统媒体库里的一条记录，那个文件也没有了。

## 语法

```
delete(uri)
```

### 参数

**`uri`**

要删的记录的地址，字符串，通常是 [`insert()`](insert.md) 兑现的那个。先按字符串转换（`String()`）。

这里没有筛选条件：给一条记录的地址，删的就是这一条。给整个集合的地址时，删掉哪些记录由保管内容的 App 决定；只给一条记录的地址。

### 返回值

`Promise<number>`，兑现成删了几条记录。

- 删了一条记录：`1`。删掉之后再 [`read()`](read.md) 这个地址，`Promise` 以 `NotFoundError` 被拒绝；再 [`update()`](update.md)，以 `NotAllowedError` 被拒绝。

和 `insert()`、`update()`、`write()` 一起，在后台按调用的先后一个接一个执行，期间界面照常响应。

删不了时 `Promise` 被拒绝，拒绝的值是一个 [`DOMException`](../dom-exception.md)：

| `name` | 什么时候 | `message` |
| --- | --- | --- |
| `'NotAllowedError'` | 保管内容的 App 不让这个 App 删，比如删别的 App 存进媒体库的文件 | `delete: this App may not do this: <地址>` |
| `'NotFoundError'` | 保管内容的 App 说这个地址上什么都没有 | `delete: there is nothing at this address: <地址>` |
| `'OperationError'` | 别的原因，比如没有这个地址指的 App | `delete: the provider refused: <地址>` |

`cause` 是一个 `Error`：`cause.name` 是 Java 抛的异常的类名，`cause.message` 是 Java 给的说明。

### 异常

不当场抛。没传参数时，`Promise` 以 `TypeError` 被拒绝：`Failed to execute 'delete' on 'ContentResolver': 1 argument required, but only 0 present.`

## 说明

App 删自己存进系统媒体库的文件，不用申请权限，也不弹对话框。

## 示例

### 删掉自己存的图片

```js
async function saveThenDelete() {
  const bitmap = Bitmap.createBitmap({ width: 8, height: 8 });
  const png = await bitmap.compress({ format: 'png' });

  const resolver = application.contentResolver;
  const columns = MediaStore.MediaColumns;
  const uri = await resolver.insert(MediaStore.Images.Media.getContentUri(MediaStore.VOLUME_EXTERNAL_PRIMARY), {
    [columns.DISPLAY_NAME]: 'temporary.png',
    [columns.MIME_TYPE]: 'image/png',
    [columns.IS_PENDING]: 1,
  });
  if (uri === null) return;
  await resolver.write(uri, png);
  console.log(await resolver.delete(uri));
  try {
    await resolver.read(uri);
  } catch (err) {
    if (err instanceof DOMException) console.log(err.name);
  }
}
saveThenDelete();
```

**结果**：控制台先输出 `1`，再输出 `NotFoundError`。

## 对应的 Android API

`ContentResolver.delete(Uri, String where, String[] selectionArgs)`，`where` 和 `selectionArgs` 固定是 `null`。Java 在调用的线程上执行，返回 `int`；这里在后台执行，返回 `Promise`。Java 抛的 `SecurityException` 对应 `NotAllowedError`。

## 参见

- [`insert()`](insert.md)：加一条记录
- [让用户选照片，把图片存进相册](../../guides/photos.md)
- [`ContentResolver`](../content-resolver.md)
