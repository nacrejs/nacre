---
type: reference
native: android.provider.MediaStore
status: partial
---

# `MediaStore`

**`MediaStore`** 给出系统媒体库的地址和列名。系统的媒体库登记着手机上大家共用的照片、视频、音频和下载的文件；相册、照片选择器、文件管理这些 App 都从它读。

这些文件放在手机的共享存储里。共享存储是手机上所有 App 都能看到的那部分存储，和每个 App 自己的那块存储（[`application.fileSystem`](file-system.md) 管的）分开。媒体库由系统保管，App 通过 [`application.contentResolver`](application/contentresolver.md) 和它打交道：

- 每一类文件是一个**集合**，有一个 `content://` 地址。比如手机自带存储上的图片集合是 `content://media/external_primary/images/media`。
- 集合里的每个文件是一条**记录**，有自己的地址。[`insert()`](content-resolver/insert.md) 兑现的就是新记录的地址。
- 记录有**列**：文件名、MIME 类型、所在的目录、是否正在写……。列名在 [`MediaStore.MediaColumns`](media-store/mediacolumns.md) 里。

App 往媒体库里存自己的文件（比如把一张图片存进相册），不用申请权限：[`insert()`](content-resolver/insert.md) 加一条记录，[`write()`](content-resolver/write.md) 写内容，[`update()`](content-resolver/update.md) 改列。怎么做见指南[让用户选照片，把图片存进相册](../guides/photos.md)。

共享存储按**存储卷**分：一块存储是一个卷。手机自带的那块是主卷，卷名是 `'external_primary'`；插上的存储卡、U 盘各是一个卷；`'external'` 是把所有卷合在一起看的卷名。集合的地址按卷分。

`MediaStore` 只有静态属性，全部只读，值在 App 运行期间不变。对象都是冻结的。

**继承关系**：没有父类。

## 构造函数

不能用 `new` 创建。`new MediaStore()` 抛：

```
TypeError: Illegal constructor: MediaStore only has static members
```

直接读 `MediaStore.VOLUME_EXTERNAL_PRIMARY` 这样的静态属性。

## 静态属性

全部只读，给它们赋值抛 `TypeError`。

存储卷：

| 属性 | 说明 |
| --- | --- |
| [`MediaStore.VOLUME_EXTERNAL`](media-store/volume_external.md) <small>只读</small> | `'external'`：所有存储卷合在一起 |
| [`MediaStore.VOLUME_EXTERNAL_PRIMARY`](media-store/volume_external_primary.md) <small>只读</small> | `'external_primary'`：手机自带的主卷 |

集合：

| 属性 | 说明 |
| --- | --- |
| [`MediaStore.Images`](media-store/images.md) <small>只读</small> | 图片。地址在 `MediaStore.Images.Media` 上 |
| [`MediaStore.Video`](media-store/video.md) <small>只读</small> | 视频。地址在 `MediaStore.Video.Media` 上 |
| [`MediaStore.Audio`](media-store/audio.md) <small>只读</small> | 音频。地址在 `MediaStore.Audio.Media` 上 |
| [`MediaStore.Downloads`](media-store/downloads.md) <small>只读</small> | 下载目录里的文件 |
| [`MediaStore.Files`](media-store/files.md) <small>只读</small> | 所有类型的文件 |

列名：

| 属性 | 说明 |
| --- | --- |
| [`MediaStore.MediaColumns`](media-store/mediacolumns.md) <small>只读</small> | 记录的列名：文件名、MIME 类型、所在的目录、是否正在写…… |

## 集合的地址

`MediaStore.Images.Media`、`MediaStore.Video.Media`、`MediaStore.Audio.Media`、`MediaStore.Downloads` 各有两个成员：

| 成员 | 是什么 |
| --- | --- |
| `EXTERNAL_CONTENT_URI` | 所有存储卷合在一起的这个集合，等于 `getContentUri(MediaStore.VOLUME_EXTERNAL)` |
| `getContentUri(volumeName)` | 某一个存储卷上的这个集合 |

`MediaStore.Files` 只有 `getContentUri()`。

存新文件时，用主卷上的集合：`getContentUri(MediaStore.VOLUME_EXTERNAL_PRIMARY)`。

## 示例

### 看看地址和列名

从空白 App 开始，在控制台输出图片集合的地址和一个列名。

```js
console.log(MediaStore.Images.Media.EXTERNAL_CONTENT_URI);
console.log(MediaStore.Images.Media.getContentUri(MediaStore.VOLUME_EXTERNAL_PRIMARY));
console.log(MediaStore.MediaColumns.DISPLAY_NAME);
```

**结果**

- 第一行是 `content://media/external/images/media`。
- 第二行是 `content://media/external_primary/images/media`。
- 第三行是 `_display_name`：列名是一个字符串，写列的值时把它当键。

### 把一张图片存进相册

```js
async function saveImage() {
  const bitmap = Bitmap.createBitmap({ width: 64, height: 64 });
  bitmap.eraseColor('#ff9800');
  const png = await bitmap.compress({ format: 'png' });

  const resolver = application.contentResolver;
  const columns = MediaStore.MediaColumns;
  const uri = await resolver.insert(MediaStore.Images.Media.getContentUri(MediaStore.VOLUME_EXTERNAL_PRIMARY), {
    [columns.DISPLAY_NAME]: 'orange.png',
    [columns.MIME_TYPE]: 'image/png',
    [columns.RELATIVE_PATH]: 'Pictures/MyApp',
    [columns.IS_PENDING]: 1,
  });
  if (uri === null) return;
  await resolver.write(uri, png);
  await resolver.update(uri, { [columns.IS_PENDING]: 0 });
  console.log('存好了', uri);
}
saveImage();
```

**效果**：控制台输出 `存好了` 和新图片的地址。一张 64 × 64 像素的橙色方块存进共享存储的 `Pictures/MyApp` 目录。

## 对应的 Android API

`android.provider.MediaStore` 的静态成员，名字一样。写法不同的几处：

| Java | JS |
| --- | --- |
| `MediaStore.Images.Media.EXTERNAL_CONTENT_URI`，一个 `Uri` | `MediaStore.Images.Media.EXTERNAL_CONTENT_URI`，一个字符串 |
| `MediaStore.Images.Media.getContentUri(volumeName)`，返回 `Uri` | `MediaStore.Images.Media.getContentUri(volumeName)`，返回字符串 |
| `MediaStore.Images.Media.DISPLAY_NAME` 这类挂在集合上的列名 | `MediaStore.MediaColumns.DISPLAY_NAME`：列名都从 `MediaStore.MediaColumns` 读 |

## 参见

- [让用户选照片，把图片存进相册](../guides/photos.md)
- [`ContentResolver`](content-resolver.md)：用这里的地址和列名加、改、删记录，读写内容
- [`pickVisualMedia()`](activity/pickvisualmedia.md)：让用户从媒体库里选照片和视频
- [`FileSystem`](file-system.md)：App 自己的那块存储
