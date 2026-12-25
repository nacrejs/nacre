---
type: reference
native: "android.content.Context#getFilesDir"
---

# `FileSystem`：`files` 属性

**`files`** 只读属性是 App 自己的文件所在目录的绝对路径。用户的数据、App 运行要用的文件放这里。

## 值

字符串。以 `/` 开头，末尾不带 `/`，以 `/files` 结尾。

- 可读：是。
- 可写：否。给它赋值抛 `TypeError`。
- 在 App 运行期间不变，所以没有变化通知。
- 在 Pixel 6（Android 17）上是 `/data/user/0/<包名>/files`。和 [`noBackupFiles`](nobackupfiles.md)、[`cache`](cache.md) 在同一个 App 目录下。
- 这个目录已经在了，可以直接往里写文件。
- 里面的文件，系统不会删，App 的进程结束后再打开还在。
- 默认进入 Android 的自动备份。
- 只有这个 App 能读写，别的 App 读不到。

不想进入备份的文件（比如这台手机专用的标识、能重新登录拿到的令牌）放在 [`noBackupFiles`](nobackupfiles.md)。

## 示例

```js
async function saveNote() {
  const fs = application.fileSystem;
  await fs.writeText(fs.files + '/note.txt', '记一笔');
  console.log(await fs.readText(fs.files + '/note.txt'));
}
saveNote();
```

**结果**：控制台输出 `记一笔`。

## 对应的 Android API

`Context.getFilesDir()`。这里是路径字符串，不是 `File`。

## 参见

- [`noBackupFiles`](nobackupfiles.md)：不进入备份的文件
- [选哪个目录](../../guides/files.md#选哪个目录)
