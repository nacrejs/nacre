---
type: reference
native: android.content.ContentResolver
status: partial
---

# `ContentResolver`

**`ContentResolver`** 表示按地址读写内容的入口：给它一个 `content://` 这类地址，它告诉你那里是什么类型的内容，并把内容读出来；它也能往一个集合里加记录，改、删记录，写记录的内容，比如把一张图片存进系统的媒体库。

在 Android 上，App 之间交给对方的图片、文件通常不是一个文件路径，而是一个 `content://` 开头的地址。内容由另一个 App（或者系统）保管，只有它知道内容在哪；这个 App 能不能读，也由它决定。键盘发来的图片、拖进来的文件、剪贴板上的某些内容、用户在照片选择器里选的照片，到手的都是这样的地址：[`ReceiveContentEvent`](receive-content-event.md) 的 `clip`、[`ClipData`](clip-data.md) 里 `uri` 不是 `null` 的项、[`pickVisualMedia()`](activity/pickvisualmedia.md) 兑现的数组。要拿到内容本身，就用 `ContentResolver` 读。

整个 App 只有一个 `ContentResolver`，从 [`application.contentResolver`](application/contentresolver.md) 拿到。所有 Android 版本上都有，不依赖页面，`main.js` 的最外层就能用。

**继承关系**：`ContentResolver` 不继承任何类。

## 构造函数

不能用 `new` 创建：`new ContentResolver()` 抛 `TypeError`，信息是 `Illegal constructor: ContentResolver is created by the system, not by new`。唯一的实例从 [`application.contentResolver`](application/contentresolver.md) 拿到，每次读到的是同一个对象。

## 实例属性

| 属性 | 说明 |
| --- | --- |
| [`persistedUriPermissions`](content-resolver/persisteduripermissions.md) <small>只读</small> | 这个 App 保留着的授权 |

## 实例方法

读：

| 方法 | 说明 |
| --- | --- |
| [`getType()`](content-resolver/gettype.md) | 地址上的内容是什么 MIME 类型，不读内容 |
| [`read()`](content-resolver/read.md) | 在后台读出地址上的全部内容，得到一个 [`Blob`](blob.md) |

加、改、删记录，写内容：

| 方法 | 说明 |
| --- | --- |
| [`insert()`](content-resolver/insert.md) | 在后台往一个集合里加一条记录，得到新记录的地址 |
| [`update()`](content-resolver/update.md) | 在后台改一条记录的列 |
| [`delete()`](content-resolver/delete.md) | 在后台删掉一条记录 |
| [`write()`](content-resolver/write.md) | 在后台把一段字节写成地址上的内容 |

保留授权：

| 方法 | 说明 |
| --- | --- |
| [`takePersistableUriPermission()`](content-resolver/takepersistableuripermission.md) | 保留读写一个地址的授权，App 下次打开后还能用 |
| [`releasePersistableUriPermission()`](content-resolver/releasepersistableuripermission.md) | 放掉保留的授权 |

## 能读哪些地址

| 地址 | 是什么 |
| --- | --- |
| `content://…` | 另一个 App 或者系统保管的内容 |
| `android.resource://…` | 某个 App 安装包里的资源，比如 `android.resource://android/drawable/ic_menu_add` 是系统自带的一个图标 |
| `file://…` | 一个文件路径 |

网络上的地址（`https://…`）用 [`fetch()`](fetch.md) 读。App 自己的文件用 [`application.fileSystem`](file-system.md) 读。

能不能读一个 `content://` 地址，由保管内容的 App 决定。不让读时，`read()` 返回的 `Promise` 以 `NotAllowedError` 被拒绝。键盘发来图片时，读它的权限随内容一起给到这个 App，在 [`receivecontent`](view/receivecontent-event.md) 的监听器里就调 `read()`。照片选择器选回来的地址，到 App 的进程结束为止都能读；要在 App 下次打开后还能读，用 [`takePersistableUriPermission()`](content-resolver/takepersistableuripermission.md) 保留授权。

## 集合和记录

保管内容的 App 把内容组织成集合和记录。比如系统的媒体库里，图片是一个集合，每张图片是集合里的一条记录。集合有一个 `content://` 地址；每条记录也有自己的地址，[`insert()`](content-resolver/insert.md) 兑现的就是它。记录有列，比如文件名、MIME 类型、所在的目录；记录的内容是文件本身的字节。

| 要做什么 | 用哪个方法 | 地址 |
| --- | --- | --- |
| 加一条记录 | [`insert()`](content-resolver/insert.md) | 集合的地址 |
| 改记录的列 | [`update()`](content-resolver/update.md) | 记录的地址 |
| 写记录的内容 | [`write()`](content-resolver/write.md) | 记录的地址 |
| 读记录的内容 | [`read()`](content-resolver/read.md) | 记录的地址 |
| 删掉记录 | [`delete()`](content-resolver/delete.md) | 记录的地址 |

能不能加、改、删，由保管内容的 App 决定。系统的媒体库让每个 App 不申请权限就能往里存文件，并改、删自己存的文件。媒体库的集合地址和列名在 [`MediaStore`](media-store.md) 里。

## 示例

### 读系统自带的一个图标

从空白 App 开始，读出系统安装包里的一个图标。

```js
async function readIcon() {
  const blob = await application.contentResolver.read('android.resource://android/drawable/ic_menu_add');
  console.log(blob instanceof Blob, blob.size > 0);
}
readIcon();
```

**结果**：控制台输出 `true true`。

### 显示键盘发来的图片

输入框收图片，键盘发来一张图片时把它显示在输入框下面。

```js
application.addEventListener('activitycreate', (e) => {
  const root = new LinearLayout();
  root.orientation = 'vertical';
  const field = new EditText();
  const preview = new ImageView();
  root.addView(field);
  root.addView(preview);
  e.activity.contentView = root;

  if (!('receiveContentMimeTypes' in View.prototype)) return;
  field.receiveContentMimeTypes = ['image/*'];
  field.addEventListener('receivecontent', (ev) => {
    const item = ev.clip.items[0];
    if (ev.source !== 'inputMethod' || item.uri === null) return;
    ev.remaining = null;
    application.contentResolver.read(item.uri)
      .then((blob) => AImageDecoder.decodeBitmap(blob))
      .then((bitmap) => {
        preview.drawable = new BitmapDrawable(bitmap);
      })
      .catch((err) => console.log('读不出这张图片', err.name));
  });
});
```

**效果**：在 Android 12 起的系统上，用户在键盘里选一张图片或 GIF 发送，图片显示在输入框下面，输入框里不插入任何文字；GIF 只显示第一帧。

### 把一张图片存进相册

存一个文件分三步：`insert()` 一条 `IS_PENDING` 是 1 的记录，`write()` 内容，再 `update()` 把 `IS_PENDING` 改成 0。`IS_PENDING` 是 1 时别的 App 看不到这个文件。

```js
async function saveImage() {
  const bitmap = Bitmap.createBitmap({ width: 64, height: 64 });
  bitmap.eraseColor('#ff0000');
  const png = await bitmap.compress({ format: 'png' });

  const resolver = application.contentResolver;
  const columns = MediaStore.MediaColumns;
  const uri = await resolver.insert(MediaStore.Images.Media.getContentUri(MediaStore.VOLUME_EXTERNAL_PRIMARY), {
    [columns.DISPLAY_NAME]: 'red-square.png',
    [columns.MIME_TYPE]: 'image/png',
    [columns.RELATIVE_PATH]: 'Pictures/MyApp',
    [columns.IS_PENDING]: 1,
  });
  if (uri === null) return;
  await resolver.write(uri, png);
  await resolver.update(uri, { [columns.IS_PENDING]: 0 });
  console.log(uri, resolver.getType(uri));
}
saveImage();
```

**效果**：控制台输出新图片的地址和 `image/png`。一张 64 × 64 像素的红色方块存进共享存储的 `Pictures/MyApp` 目录。

## 对应的 Android API

| Java | JS |
| --- | --- |
| `context.getContentResolver()` | `application.contentResolver` |
| `resolver.getType(uri)` | `resolver.getType('content://…')` |
| `resolver.openInputStream(uri)`，再读到末尾 | `await resolver.read('content://…')` |
| `resolver.insert(uri, values)` | `await resolver.insert('content://…', { … })` |
| `resolver.update(uri, values, null, null)` | `await resolver.update('content://…', { … })` |
| `resolver.delete(uri, null, null)` | `await resolver.delete('content://…')` |
| `resolver.openOutputStream(uri, "wt")`，写完关掉 | `await resolver.write('content://…', data)` |
| `resolver.takePersistableUriPermission(uri, Intent.FLAG_GRANT_READ_URI_PERMISSION)` | `resolver.takePersistableUriPermission('content://…')` |
| `resolver.releasePersistableUriPermission(uri, Intent.FLAG_GRANT_READ_URI_PERMISSION)` | `resolver.releasePersistableUriPermission('content://…')` |
| `resolver.getPersistedUriPermissions()` | `resolver.persistedUriPermissions` |

Java 的地址是 `Uri` 对象，这里是字符串。Java 的 `openInputStream()` 在调用的线程上打开，给一个要自己读完、关掉的流；这里在后台读完，给一个 `Blob`。`insert()`、`update()`、`delete()`、`write()` 也在后台进行，返回 `Promise`；`ContentValues` 换成普通对象。

## 参见

- [`receivecontent`](view/receivecontent-event.md)：键盘发图片、粘贴、拖放进来的内容从这里到手
- [`ClipData`](clip-data.md)：`items` 里的 `uri` 是要用它读的地址
- [`AImageDecoder`](a-image-decoder.md)：把读到的 `Blob` 解码成图片
- [`FileSystem`](file-system.md)：读写 App 自己的文件
- [`MediaStore`](media-store.md)：系统媒体库的集合地址和列名
- [`pickVisualMedia()`](activity/pickvisualmedia.md)：让用户选照片和视频，得到地址
- [让用户选照片，把图片存进相册](../guides/photos.md)
