---
type: reference
native: "android.content.ContentResolver#takePersistableUriPermission"
---

# `ContentResolver`：`takePersistableUriPermission()` 方法

**`takePersistableUriPermission()`** 方法把系统给这个 App 的、读写一个地址的授权保留下来，App 的进程结束、下次再打开之后还能用这个地址。

用户在照片选择器里选了一张照片，App 就得到了读这张照片的授权。这份授权默认只到 App 的进程结束为止；App 下次打开时还要读这张照片（比如把它当头像），就在拿到地址之后调这个方法。

## 语法

```
takePersistableUriPermission(uri)
takePersistableUriPermission(uri, options)
```

### 参数

**`uri`**

要保留授权的地址，字符串，比如 [`pickVisualMedia()`](../activity/pickvisualmedia.md) 兑现的地址。先按字符串转换（`String()`）。

**`options`** <small>可选</small>

一个对象，说保留哪几种授权。不传、传 `null` 或 `undefined` 时，成员都取默认值。

**`options.read`** <small>可选</small>

是否保留读的授权，布尔值，按 `Boolean()` 转换。默认 `true`。

**`options.write`** <small>可选</small>

是否保留写的授权，布尔值，按 `Boolean()` 转换。默认 `false`。

`read` 和 `write` 不能都是 `false`。

### 返回值

无（`undefined`）。它当场完成，不返回 `Promise`。

### 异常

**`TypeError`**

- 没传参数：`Failed to execute 'takePersistableUriPermission' on 'ContentResolver': 1 argument required, but only 0 present.`
- `options` 不是对象：`Failed to execute 'takePersistableUriPermission' on 'ContentResolver': options must be an object, got true`（`got` 后面是传进来的值）
- `read` 和 `write` 都是 `false`：`Failed to execute 'takePersistableUriPermission' on 'ContentResolver': read or write must be true`

**`DOMException`**

- 没有可以保留的授权，`NotAllowedError`：`takePersistableUriPermission: this App may not do this: <地址>`。`cause` 是一个 `Error`，`cause.name` 是 `'SecurityException'`。App 自己存进媒体库的文件就是这样：App 本来就能读写它们，不是别人给的授权，没有什么可保留的。
- 别的原因，`OperationError`：`takePersistableUriPermission: the provider refused: <地址>`。

## 说明

- 保留下来的授权在 [`persistedUriPermissions`](persisteduripermissions.md) 里。不再需要时用 [`releasePersistableUriPermission()`](releasepersistableuripermission.md) 放掉。
- 保留下来的授权在 App 的进程结束、手机重启之后还在，到放掉或者卸载 App 为止。
- 照片选择器选回来的地址能保留读的授权。

## 示例

### 记住用户选的头像

```js
const activity = application.activities[0];
if (activity !== undefined) {
  activity.pickVisualMedia({ mediaType: 'imageOnly' }).then((uris) => {
    const uri = uris[0];
    if (uri === undefined) return;
    application.contentResolver.takePersistableUriPermission(uri);
    application.storage.set('avatar', uri);
    console.log(application.contentResolver.persistedUriPermissions.length);
  });
}
```

**效果**：用户选了一张照片之后，控制台输出 `1`（之前没有保留过别的授权时）。地址存进 [`application.storage`](../shared-preferences.md)，App 下次打开时读出来，还能用 `read()` 读这张照片。

### 自己存的图片没有授权可保留

```js
async function keepOwnImage() {
  const resolver = application.contentResolver;
  const columns = MediaStore.MediaColumns;
  const uri = await resolver.insert(MediaStore.Images.Media.getContentUri(MediaStore.VOLUME_EXTERNAL_PRIMARY), {
    [columns.DISPLAY_NAME]: 'mine.png',
    [columns.MIME_TYPE]: 'image/png',
    [columns.IS_PENDING]: 1,
  });
  if (uri === null) return;
  try {
    resolver.takePersistableUriPermission(uri);
  } catch (err) {
    if (err instanceof DOMException) console.log(err.name);
  }
  await resolver.delete(uri);
}
keepOwnImage();
```

**结果**：控制台输出 `NotAllowedError`。

## 对应的 Android API

`ContentResolver.takePersistableUriPermission(Uri, int modeFlags)`。Java 的 `modeFlags` 是 `Intent.FLAG_GRANT_READ_URI_PERMISSION` 和 `Intent.FLAG_GRANT_WRITE_URI_PERMISSION` 的组合，这里是 `{ read, write }`，不传时只保留读。Java 抛的 `SecurityException` 对应 `NotAllowedError`。

## 参见

- [`releasePersistableUriPermission()`](releasepersistableuripermission.md)：放掉保留的授权
- [`persistedUriPermissions`](persisteduripermissions.md)：保留着哪些授权
- [`pickVisualMedia()`](../activity/pickvisualmedia.md)：让用户选照片，得到地址
- [让用户选照片，把图片存进相册](../../guides/photos.md)
- [`ContentResolver`](../content-resolver.md)
