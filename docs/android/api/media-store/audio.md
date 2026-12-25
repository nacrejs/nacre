---
type: reference
native: android.provider.MediaStore.Audio.Media
---

# `MediaStore.Audio` 静态属性

**`MediaStore.Audio`** 静态属性给出媒体库里音频这个集合的地址。地址在它唯一的成员 `MediaStore.Audio.Media` 上。

## 值

一个冻结的对象，只有一个成员 `Media`。`MediaStore.Audio.Media` 也是冻结的对象，有两个成员：

| 成员 | 类型 | 意思 |
| --- | --- | --- |
| `EXTERNAL_CONTENT_URI` | 字符串 | `'content://media/external/audio/media'`：所有存储卷合在一起的音频集合。存新文件不用它，用 `getContentUri(MediaStore.VOLUME_EXTERNAL_PRIMARY)` |
| `getContentUri(volumeName)` | 函数 | 某一个存储卷上的音频集合的地址，见下面 |

- 可读：是。每次读到同一个对象。
- 可写：否。给 `MediaStore.Audio` 赋值抛 `TypeError`；对象是冻结的，给它的成员赋值也抛 `TypeError`。
- App 运行期间不变，没有变化通知。
- 这个集合里是音频文件：音乐、录音、铃声这些。

### `getContentUri()`

```
MediaStore.Audio.Media.getContentUri(volumeName)
```

**`volumeName`**

存储卷的卷名，字符串，比如 [`MediaStore.VOLUME_EXTERNAL_PRIMARY`](volume_external_primary.md)。按字符串转换（`String()`），`null` 和 `undefined` 当空串。

返回这个卷上音频集合的地址：`'content://media/<卷名>/audio/media'`。它只拼出地址，不检查这个卷在不在。

抛 `TypeError`：

- 没传参数：`Failed to execute 'getContentUri': 1 argument required, but only 0 present.`
- 卷名是空串：`Failed to execute 'getContentUri': the volume name is empty`

## 示例

```js
console.log(MediaStore.Audio.Media.EXTERNAL_CONTENT_URI);
console.log(MediaStore.Audio.Media.getContentUri(MediaStore.VOLUME_EXTERNAL_PRIMARY));
```

**结果**：控制台输出 `content://media/external/audio/media` 和 `content://media/external_primary/audio/media`。

## 对应的 Android API

`MediaStore.Audio.Media.EXTERNAL_CONTENT_URI` 和 `MediaStore.Audio.Media.getContentUri(String volumeName)`。Java 给的是 `Uri`，这里是字符串。Java 里 `MediaStore.Audio.Media` 上的列名，这里从 [`MediaStore.MediaColumns`](mediacolumns.md) 读。

## 参见

- [`MediaStore.Video`](video.md)：视频的集合
- [`insert()`](../content-resolver/insert.md)：往集合里加一条记录
- [`MediaStore`](../media-store.md)
