---
type: reference
native: "android.content.ContentResolver#update"
---

# `ContentResolver`：`update()` 方法

**`update()`** 方法在后台改一条记录的列，兑现成改了几条记录。

## 语法

```
update(uri, values)
```

### 参数

**`uri`**

要改的记录的地址，字符串，通常是 [`insert()`](insert.md) 兑现的那个。先按字符串转换（`String()`）。

这里没有筛选条件：给一条记录的地址，改的就是这一条。给整个集合的地址时，改到哪些记录由保管内容的 App 决定；只给一条记录的地址。

**`values`**

要改的列和新的值，一个对象：键是列名，值是新的值。没写的列不变。写法和 [`insert()`](insert.md#参数) 的 `values` 一样：字符串、有限数、布尔值、`null`、`Uint8Array`，`undefined` 是不改这一列。

### 返回值

`Promise<number>`，兑现成改了几条记录：给一条记录的地址、改成了，是 `1`。

和 `insert()`、`delete()`、`write()` 一起，在后台按调用的先后一个接一个执行，期间界面照常响应。

改不了时 `Promise` 被拒绝，拒绝的值是一个 [`DOMException`](../dom-exception.md)：

| `name` | 什么时候 | `message` |
| --- | --- | --- |
| `'NotAllowedError'` | 保管内容的 App 不让这个 App 改。系统的媒体库里，记录已经删了也是这个。改别的 App 存进去的文件也是这个 | `update: this App may not do this: <地址>` |
| `'NotFoundError'` | 保管内容的 App 说这个地址上什么都没有 | `update: there is nothing at this address: <地址>` |
| `'QuotaExceededError'` | 手机的存储空间满了 | `update: no space left on the device: <地址>` |
| `'OperationError'` | 别的原因，比如没有这个地址指的 App，列的值不对 | `update: the provider refused: <地址>` |

`cause` 是一个 `Error`：`cause.name` 是 Java 抛的异常的类名，`cause.message` 是 Java 给的说明。

内存不够时，以 `RangeError` 被拒绝：`out of memory: …`。

### 异常

不当场抛。参数不对时，`Promise` 以 `TypeError` 被拒绝：

- 参数不到两个：`Failed to execute 'update' on 'ContentResolver': 2 arguments required, but only 1 present.`
- `values` 不是对象：`Failed to execute 'update' on 'ContentResolver': values must be an object, got "x"`（`got` 后面是传进来的值）
- 有一个列名是空串：`Failed to execute 'update' on 'ContentResolver': a column name is empty`
- 有一个值是 `NaN` 或 `Infinity`：`Failed to execute 'update' on 'ContentResolver': column "width" is not a finite number`
- 有一个值不是能写的类型：`Failed to execute 'update' on 'ContentResolver': column "title" has an unsupported value Function; expected a string, a number, a boolean, null or a Uint8Array`

## 示例

### 写完内容，让别的 App 看得到

```js
async function saveBlueSquare() {
  const bitmap = Bitmap.createBitmap({ width: 64, height: 64 });
  bitmap.eraseColor('#0000ff');
  const png = await bitmap.compress({ format: 'png' });

  const resolver = application.contentResolver;
  const columns = MediaStore.MediaColumns;
  const uri = await resolver.insert(MediaStore.Images.Media.getContentUri(MediaStore.VOLUME_EXTERNAL_PRIMARY), {
    [columns.DISPLAY_NAME]: 'blue-square.png',
    [columns.MIME_TYPE]: 'image/png',
    [columns.IS_PENDING]: 1,
  });
  if (uri === null) return;
  await resolver.write(uri, png);
  const changed = await resolver.update(uri, { [columns.IS_PENDING]: 0 });
  console.log(changed);
}
saveBlueSquare();
```

**效果**：控制台输出 `1`。`IS_PENDING` 改成 0 之后，别的 App 就能看到这张图片。

### 记录删了以后再改

```js
async function updateAfterDelete() {
  const resolver = application.contentResolver;
  const columns = MediaStore.MediaColumns;
  const uri = await resolver.insert(MediaStore.Images.Media.getContentUri(MediaStore.VOLUME_EXTERNAL_PRIMARY), {
    [columns.DISPLAY_NAME]: 'empty.png',
    [columns.MIME_TYPE]: 'image/png',
    [columns.IS_PENDING]: 1,
  });
  if (uri === null) return;
  await resolver.delete(uri);
  try {
    await resolver.update(uri, { [columns.IS_PENDING]: 0 });
  } catch (err) {
    if (err instanceof DOMException) console.log(err.name);
  }
}
updateAfterDelete();
```

**结果**：控制台输出 `NotAllowedError`：系统的媒体库里，删掉的记录不能再改。

## 对应的 Android API

`ContentResolver.update(Uri, ContentValues, String where, String[] selectionArgs)`，`where` 和 `selectionArgs` 固定是 `null`。Java 在调用的线程上执行，返回 `int`；这里在后台执行，返回 `Promise`。`values` 的写法见 [`insert()`](insert.md#对应的-android-api)。

## 参见

- [`insert()`](insert.md)：加一条记录
- [`MediaStore.MediaColumns`](../media-store/mediacolumns.md)：系统媒体库的列名
- [让用户选照片，把图片存进相册](../../guides/photos.md)
- [`ContentResolver`](../content-resolver.md)
