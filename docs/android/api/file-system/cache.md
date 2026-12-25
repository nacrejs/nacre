---
type: reference
native: "android.content.Context#getCacheDir"
---

# `FileSystem`：`cache` 属性

**`cache`** 只读属性是能重新得到的内容（下载的图片、接口返回的缓存）所在目录的绝对路径。

## 值

字符串。以 `/` 开头，末尾不带 `/`，以 `/cache` 结尾。

- 可读：是。
- 可写：否。给它赋值抛 `TypeError`。
- 在 App 运行期间不变，所以没有变化通知。
- 和 [`files`](files.md)、[`noBackupFiles`](nobackupfiles.md) 在同一个 App 目录下。
- **手机存储空间不够时，系统会删里面的文件。** 用户也能在系统设置里清除 App 的缓存。
- 不进入 Android 的自动备份。

系统可能已经删了这里的文件。读之前先用 [`exists()`](exists.md) 判断还在不在，不在就重新下载。往里写之前先用 [`makeDirectory()`](makedirectory.md) 建一个自己的子目录。

## 示例

```js
const fs = application.fileSystem;
const imagePath = fs.cache + '/images/avatar.png';
console.log(imagePath.startsWith(fs.cache));
```

**结果**：控制台输出 `true`。

## 对应的 Android API

`Context.getCacheDir()`。这里是路径字符串，不是 `File`。

## 参见

- [把下载的图片存进缓存目录](../../guides/files.md#把下载的图片存进缓存目录)
- [选哪个目录](../../guides/files.md#选哪个目录)
