---
type: reference
native: "android.content.Context#getNoBackupFilesDir"
---

# `FileSystem`：`noBackupFiles` 属性

**`noBackupFiles`** 只读属性是不进入备份的文件所在目录的绝对路径。只对这台手机有意义的文件放这里，比如这台手机专用的标识。

## 值

字符串。以 `/` 开头，末尾不带 `/`，以 `/no_backup` 结尾。

- 可读：是。
- 可写：否。给它赋值抛 `TypeError`。
- 在 App 运行期间不变，所以没有变化通知。
- 和 [`files`](files.md)、[`cache`](cache.md) 在同一个 App 目录下。
- 里面的文件，系统不会删。
- 不进入 Android 的自动备份，换手机恢复备份之后没有这里的文件。

往里写之前先用 [`makeDirectory()`](makedirectory.md) 建一个自己的子目录，不用管这个目录本身在不在。

## 示例

```js
async function saveDeviceId() {
  const fs = application.fileSystem;
  const dir = fs.noBackupFiles + '/device';
  await fs.makeDirectory(dir);
  await fs.writeText(dir + '/id.txt', crypto.randomUUID());
  console.log((await fs.readText(dir + '/id.txt')).length);
}
saveDeviceId();
```

**结果**：控制台输出 `36`，是一个 UUID 的长度。

## 对应的 Android API

`Context.getNoBackupFilesDir()`。这里是路径字符串，不是 `File`。

## 参见

- [`files`](files.md)：进入备份的文件
- [选哪个目录](../../guides/files.md#选哪个目录)
