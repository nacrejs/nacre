---
type: reference
native: android.provider.MediaStore.Images.Media
---

# `MediaStore.Images` 静态属性

**`MediaStore.Images`** 静态属性给出媒体库里图片这个集合的地址。地址在它唯一的成员 `MediaStore.Images.Media` 上。

## 值

一个冻结的对象，只有一个成员 `Media`。`MediaStore.Images.Media` 也是冻结的对象，有两个成员：

| 成员 | 类型 | 意思 |
| --- | --- | --- |
| `EXTERNAL_CONTENT_URI` | 字符串 | `'content://media/external/images/media'`：所有存储卷合在一起的图片集合。存新文件不用它，用 `getContentUri(MediaStore.VOLUME_EXTERNAL_PRIMARY)` |
| `getContentUri(volumeName)` | 函数 | 某一个存储卷上的图片集合的地址，见下面 |

- 可读：是。每次读到同一个对象。
- 可写：否。给 `MediaStore.Images` 赋值抛 `TypeError`；对象是冻结的，给它的成员赋值也抛 `TypeError`。
- App 运行期间不变，没有变化通知。
- 这个集合里是图片文件。存图片时，[`RELATIVE_PATH`](mediacolumns.md) 写 `'Pictures/'` 开头的目录，比如 `'Pictures/MyApp'`。

### `getContentUri()`

```
MediaStore.Images.Media.getContentUri(volumeName)
```

**`volumeName`**

存储卷的卷名，字符串，比如 [`MediaStore.VOLUME_EXTERNAL_PRIMARY`](volume_external_primary.md)。按字符串转换（`String()`），`null` 和 `undefined` 当空串。

返回这个卷上图片集合的地址：`'content://media/<卷名>/images/media'`。它只拼出地址，不检查这个卷在不在。

抛 `TypeError`：

- 没传参数：`Failed to execute 'getContentUri': 1 argument required, but only 0 present.`
- 卷名是空串：`Failed to execute 'getContentUri': the volume name is empty`

## 示例

```js
console.log(MediaStore.Images.Media.EXTERNAL_CONTENT_URI);
console.log(MediaStore.Images.Media.getContentUri(MediaStore.VOLUME_EXTERNAL_PRIMARY));
```

**结果**：控制台输出 `content://media/external/images/media` 和 `content://media/external_primary/images/media`。

## 对应的 Android API

`MediaStore.Images.Media.EXTERNAL_CONTENT_URI` 和 `MediaStore.Images.Media.getContentUri(String volumeName)`。Java 给的是 `Uri`，这里是字符串。Java 里 `MediaStore.Images.Media` 上的列名，这里从 [`MediaStore.MediaColumns`](mediacolumns.md) 读。

## 参见

- [`insert()`](../content-resolver/insert.md)：往图片集合里加一张图片
- [让用户选照片，把图片存进相册](../../guides/photos.md)
- [`MediaStore`](../media-store.md)
