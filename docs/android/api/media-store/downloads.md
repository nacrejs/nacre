---
type: reference
native: android.provider.MediaStore.Downloads
---

# `MediaStore.Downloads` 静态属性

**`MediaStore.Downloads`** 静态属性给出媒体库里下载这个集合的地址：共享存储的下载目录里的文件，什么类型都有，比如 PDF、压缩包。

## 值

一个冻结的对象，有两个成员：

| 成员 | 类型 | 意思 |
| --- | --- | --- |
| `EXTERNAL_CONTENT_URI` | 字符串 | `'content://media/external/downloads'`：所有存储卷合在一起的下载集合。存新文件不用它，用 `getContentUri(MediaStore.VOLUME_EXTERNAL_PRIMARY)` |
| `getContentUri(volumeName)` | 函数 | 某一个存储卷上的下载集合的地址，见下面 |

- 可读：是。每次读到同一个对象。
- 可写：否。给 `MediaStore.Downloads` 赋值抛 `TypeError`；对象是冻结的，给它的成员赋值也抛 `TypeError`。
- App 运行期间不变，没有变化通知。
- 和图片、视频、音频不同，成员直接在 `MediaStore.Downloads` 上，中间没有 `Media`。

### `getContentUri()`

```
MediaStore.Downloads.getContentUri(volumeName)
```

**`volumeName`**

存储卷的卷名，字符串，比如 [`MediaStore.VOLUME_EXTERNAL_PRIMARY`](volume_external_primary.md)。按字符串转换（`String()`），`null` 和 `undefined` 当空串。

返回这个卷上下载集合的地址：`'content://media/<卷名>/downloads'`。它只拼出地址，不检查这个卷在不在。

抛 `TypeError`：

- 没传参数：`Failed to execute 'getContentUri': 1 argument required, but only 0 present.`
- 卷名是空串：`Failed to execute 'getContentUri': the volume name is empty`

## 示例

```js
console.log(MediaStore.Downloads.EXTERNAL_CONTENT_URI);
console.log(MediaStore.Downloads.getContentUri(MediaStore.VOLUME_EXTERNAL_PRIMARY));
```

**结果**：控制台输出 `content://media/external/downloads` 和 `content://media/external_primary/downloads`。

## 对应的 Android API

`MediaStore.Downloads.EXTERNAL_CONTENT_URI` 和 `MediaStore.Downloads.getContentUri(String volumeName)`。Java 给的是 `Uri`，这里是字符串。Java 里 `MediaStore.Downloads` 上的列名，这里从 [`MediaStore.MediaColumns`](mediacolumns.md) 读。

## 参见

- [`MediaStore.Files`](files.md)：所有类型的文件
- [`insert()`](../content-resolver/insert.md)：往集合里加一条记录
- [`MediaStore`](../media-store.md)
