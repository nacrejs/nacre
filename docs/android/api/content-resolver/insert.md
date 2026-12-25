---
type: reference
native: "android.content.ContentResolver#insert"
---

# `ContentResolver`：`insert()` 方法

**`insert()`** 方法在后台往一个集合里加一条记录，兑现成新记录的地址。

集合和记录是保管内容的 App 组织内容的方式：比如系统的媒体库里，图片是一个集合，每张图片是其中一条记录。集合和记录各有自己的 `content://` 地址；记录有列，比如文件名、MIME 类型。见[集合和记录](../content-resolver.md#集合和记录)。

## 语法

```
insert(uri, values)
```

### 参数

**`uri`**

集合的地址，字符串。先按字符串转换（`String()`）。系统媒体库的集合地址在 [`MediaStore`](../media-store.md) 里，比如存图片用 `MediaStore.Images.Media.getContentUri(MediaStore.VOLUME_EXTERNAL_PRIMARY)`。

**`values`**

新记录各列的值，一个对象：键是列名，值是这一列的值。系统媒体库的列名在 [`MediaStore.MediaColumns`](../media-store/mediacolumns.md) 里，写成计算属性名：`{ [MediaStore.MediaColumns.DISPLAY_NAME]: 'receipt.png' }`。

| 值 | 存成 |
| --- | --- |
| 字符串 | 文字 |
| 安全整数（`Number.isSafeInteger()` 是 `true` 的数） | 整数 |
| 别的有限数 | 小数 |
| 布尔值 | 布尔值 |
| `null` | 空值 |
| `Uint8Array` | 一串字节 |
| `undefined` | 不写这一列 |

别的值（函数、`NaN`、`Infinity`、`Uint8Array` 以外的对象）和空串的列名都是 `TypeError`。哪些列能写、每一列收什么值，由保管内容的 App 决定。

### 返回值

`Promise<string | null>`。

- 加好了：兑现成新记录的地址，比如系统媒体库里的记录以 `content://media/` 开头。用这个地址 [`write()`](write.md) 内容、[`update()`](update.md) 列、[`delete()`](delete.md) 删掉。
- 保管内容的 App 加好了、但没有给出地址：`null`。

`insert()`、`update()`、`delete()`、`write()` 在后台进行，期间界面照常响应。它们按调用的先后一个接一个执行。

加不了时 `Promise` 被拒绝，拒绝的值是一个 [`DOMException`](../dom-exception.md)，用 `name` 判断出了什么错：

| `name` | 什么时候 | `message` |
| --- | --- | --- |
| `'NotAllowedError'` | 保管内容的 App 不让这个 App 加 | `insert: this App may not do this: <地址>` |
| `'NotFoundError'` | 保管内容的 App 说这个地址上什么都没有 | `insert: there is nothing at this address: <地址>` |
| `'QuotaExceededError'` | 手机的存储空间满了 | `insert: no space left on the device: <地址>` |
| `'OperationError'` | 别的原因，比如没有这个地址指的 App，列的值不对 | `insert: the provider refused: <地址>` |

`cause` 是一个 `Error`：`cause.name` 是 Java 抛的异常的类名，比如 `'SecurityException'`、`'IllegalArgumentException'`；`cause.message` 是 Java 给的说明。

内存不够时，以 `RangeError` 被拒绝：`out of memory: …`。

### 异常

不当场抛。参数不对时，`Promise` 以 `TypeError` 被拒绝：

- 参数不到两个：`Failed to execute 'insert' on 'ContentResolver': 2 arguments required, but only 1 present.`
- `values` 不是对象：`Failed to execute 'insert' on 'ContentResolver': values must be an object, got "x"`（`got` 后面是传进来的值）
- 有一个列名是空串：`Failed to execute 'insert' on 'ContentResolver': a column name is empty`
- 有一个值是 `NaN` 或 `Infinity`：`Failed to execute 'insert' on 'ContentResolver': column "width" is not a finite number`
- 有一个值不是上表里的类型：`Failed to execute 'insert' on 'ContentResolver': column "title" has an unsupported value Function; expected a string, a number, a boolean, null or a Uint8Array`

## 说明

往系统的媒体库里加 App 自己的文件，不用申请权限。存一个文件分三步：先 `insert()` 一条 [`IS_PENDING`](../media-store/mediacolumns.md) 是 1 的记录，再 `write()` 文件的内容，最后 `update()` 把 `IS_PENDING` 改成 0。`IS_PENDING` 是 1 时，别的 App 看不到这个文件，所以相册里不会出现一个写了一半的文件。

## 示例

### 把一张图片存进相册

```js
async function saveRedSquare() {
  const bitmap = Bitmap.createBitmap({ width: 64, height: 64 });
  bitmap.eraseColor('#ff0000');
  const png = await bitmap.compress({ format: 'png' });

  const resolver = application.contentResolver;
  const columns = MediaStore.MediaColumns;
  const collection = MediaStore.Images.Media.getContentUri(MediaStore.VOLUME_EXTERNAL_PRIMARY);
  const uri = await resolver.insert(collection, {
    [columns.DISPLAY_NAME]: 'red-square.png',
    [columns.MIME_TYPE]: 'image/png',
    [columns.RELATIVE_PATH]: 'Pictures/MyApp',
    [columns.IS_PENDING]: 1,
  });
  if (uri === null) return;
  await resolver.write(uri, png);
  await resolver.update(uri, { [columns.IS_PENDING]: 0 });
  console.log(uri);
}
saveRedSquare();
```

**效果**

- 控制台输出新记录的地址，以 `content://media/` 开头。
- 一张 64 × 64 像素的红色方块存进手机共享存储的 `Pictures/MyApp` 目录。

### 列名写错

```js
application.contentResolver
  .insert(MediaStore.Images.Media.getContentUri(MediaStore.VOLUME_EXTERNAL_PRIMARY), { '': 1 })
  .catch((err) => console.log(err instanceof TypeError, err instanceof Error ? err.message : ''));
```

**结果**：控制台输出 `true Failed to execute 'insert' on 'ContentResolver': a column name is empty`。

## 对应的 Android API

`ContentResolver.insert(Uri, ContentValues)`。Java 在调用的线程上执行，返回 `Uri`；这里在后台执行，返回 `Promise`，地址是字符串。`ContentValues` 换成普通对象：安全整数给 Java 的 `Long`，别的数给 `Double`，`Uint8Array` 给 `byte[]`，`null` 是 `putNull()`。Java 抛的 `SecurityException` 对应 `NotAllowedError`，`FileNotFoundException` 对应 `NotFoundError`。

## 参见

- [让用户选照片，把图片存进相册](../../guides/photos.md)：把图片存进相册的完整做法
- [`write()`](write.md)：写新记录的内容
- [`update()`](update.md)：改列的值
- [`MediaStore`](../media-store.md)：系统媒体库的集合地址和列名
- [`ContentResolver`](../content-resolver.md)
