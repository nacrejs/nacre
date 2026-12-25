---
type: reference
native: android.provider.MediaStore.MediaColumns
---

# `MediaStore.MediaColumns` 静态属性

**`MediaStore.MediaColumns`** 静态属性是媒体库里记录的列名。媒体库里的每个文件是一条记录，列是记录的各项信息：文件名、MIME 类型、所在的目录、大小……。[`insert()`](../content-resolver/insert.md) 和 [`update()`](../content-resolver/update.md) 用列名当键写值。

## 值

一个冻结的对象：键是常量名，值是列名字符串。比如 `MediaStore.MediaColumns.DISPLAY_NAME` 是 `'_display_name'`，`MIME_TYPE` 是 `'mime_type'`，`RELATIVE_PATH` 是 `'relative_path'`，`IS_PENDING` 是 `'is_pending'`。写值时用常量，不要自己写列名字符串。

- 可读：是。每次读到同一个对象。
- 可写：否。给 `MediaStore.MediaColumns` 赋值抛 `TypeError`；对象是冻结的，给它的成员赋值也抛 `TypeError`。
- App 运行期间不变，没有变化通知。
- `INFERRED_DATE`、`OEM_METADATA` 是 Android 16 起才有的列。更老的系统上对象里没有它们：`'INFERRED_DATE' in MediaStore.MediaColumns` 是 `false`，读到 `undefined`。

### 存文件时写的列

存一个文件时，一般写这四列：

| 常量 | 值的类型 | 写什么 |
| --- | --- | --- |
| `DISPLAY_NAME` | 字符串 | 文件名，带扩展名，比如 `'receipt.png'` |
| `MIME_TYPE` | 字符串 | 文件的 MIME 类型，比如 `'image/png'` |
| `RELATIVE_PATH` | 字符串 | 放在共享存储的哪个目录下，比如 `'Pictures/MyApp'`。第一段是集合规定的目录，图片是 `Pictures` |
| `IS_PENDING` | 整数 | `1`：这个文件正在写，别的 App 看不到它。写完改成 `0`，别的 App 才看得到 |

`SIZE`、`WIDTH`、`HEIGHT`、`DURATION` 这类描述文件内容的列，由系统读了文件之后填，不用自己写。

### 全部列

| 常量 | 意思 |
| --- | --- |
| `ALBUM` | 专辑名 |
| `ALBUM_ARTIST` | 专辑的艺术家 |
| `ARTIST` | 艺术家 |
| `AUTHOR` | 作者 |
| `BITRATE` | 码率，单位位/秒 |
| `BUCKET_DISPLAY_NAME` | 所在目录的名字，相册 App 把它当相册名 |
| `BUCKET_ID` | 所在目录的编号 |
| `CAPTURE_FRAMERATE` | 拍摄时的帧率，单位帧/秒 |
| `CD_TRACK_NUMBER` | 在 CD 上是第几首 |
| `COMPILATION` | 合辑 |
| `COMPOSER` | 作曲 |
| `DATE_ADDED` | 加进媒体库的时刻，单位秒，从 1970 年 1 月 1 日（UTC）算起 |
| `DATE_EXPIRES` | 到期的时刻，单位秒，从 1970 年 1 月 1 日（UTC）算起。正在写或者在回收站里的文件，到期后由系统删掉 |
| `DATE_MODIFIED` | 最后修改的时刻，单位秒，从 1970 年 1 月 1 日（UTC）算起 |
| `DATE_TAKEN` | 拍摄的时刻，单位毫秒，从 1970 年 1 月 1 日（UTC）算起 |
| `DISC_NUMBER` | 第几张碟 |
| `DISPLAY_NAME` | 文件名 |
| `DOCUMENT_ID` | 文件的 XMP 元数据里的文档编号 |
| `DURATION` | 时长，单位毫秒 |
| `GENERATION_ADDED` | 加进媒体库时媒体库的代数。媒体库每变一次，代数加一 |
| `GENERATION_MODIFIED` | 最后修改时媒体库的代数 |
| `GENRE` | 流派 |
| `HEIGHT` | 高，单位像素 |
| `INFERRED_DATE` | 系统推断出的文件日期。Android 16 起 |
| `INSTANCE_ID` | 文件的 XMP 元数据里的实例编号 |
| `IS_DOWNLOAD` | 是不是在下载目录里 |
| `IS_DRM` | 是不是有版权保护（DRM） |
| `IS_FAVORITE` | 用户是不是收藏了它 |
| `IS_PENDING` | 是不是正在写：`1` 是，`0` 不是 |
| `IS_TRASHED` | 是不是在回收站里 |
| `MIME_TYPE` | MIME 类型 |
| `NUM_TRACKS` | 一共几首 |
| `OEM_METADATA` | 手机厂商写的元数据。Android 16 起 |
| `ORIENTATION` | 旋转了多少，单位度，顺时针：0、90、180、270 |
| `ORIGINAL_DOCUMENT_ID` | 文件的 XMP 元数据里的原始文档编号 |
| `OWNER_PACKAGE_NAME` | 存这个文件的 App 的包名 |
| `RELATIVE_PATH` | 在存储卷里的目录 |
| `RESOLUTION` | 分辨率，写成文字 |
| `SIZE` | 大小，单位字节 |
| `TITLE` | 标题 |
| `VOLUME_NAME` | 在哪个存储卷上 |
| `WIDTH` | 宽，单位像素 |
| `WRITER` | 编剧 |
| `XMP` | 文件的 XMP 元数据，一串字节 |
| `YEAR` | 年份 |

## 示例

```js
const columns = MediaStore.MediaColumns;
console.log(columns.DISPLAY_NAME, columns.IS_PENDING);
console.log(columns.INFERRED_DATE ?? '这台手机上没有');
```

**结果**：第一行输出 `_display_name is_pending`。第二行在 Android 16 起的系统上输出列名，更老的系统上输出 `这台手机上没有`。

## 对应的 Android API

`MediaStore.MediaColumns` 的常量，名字和值一样。Java 里 `MediaStore.Images.Media` 这类集合上也挂着这些列名；这里列名只在 `MediaStore.MediaColumns` 上。

## 参见

- [`insert()`](../content-resolver/insert.md)：用列名写新记录的值
- [`update()`](../content-resolver/update.md)：改记录的值
- [让用户选照片，把图片存进相册](../../guides/photos.md)
- [`MediaStore`](../media-store.md)
