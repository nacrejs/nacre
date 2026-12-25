---
type: reference
native: java.nio.file.Files
status: partial
---

# `FileSystem`

**`FileSystem`** 表示 App 自己的文件存储。它给出四个目录的路径（三个能读写的，一个是项目的 `assets/` 在安装包里的位置，只能读），并提供读文件、写文件、建目录、列目录、删除、移动、复制、查文件信息的方法。

App 里只有一个 `FileSystem`，从 [`application.fileSystem`](application/filesystem.md) 拿到。它不依赖页面，`main.js` 的顶层就能用。

读写的方法都返回 `Promise`。读写在后台的线程上进行，期间界面照常响应。同时发出的几个操作各自进行，完成的先后不一定是调用的先后；要按顺序做，就一个一个 `await`。出错时 `Promise` 被拒绝，不会兑现成 `false` 或 `null`，拒绝的值见[出错时得到什么](#出错时得到什么)。

用户设置和少量状态放在 [`application.storage`](shared-preferences.md)。怎么选目录、怎么读写，见指南[读写文件](../guides/files.md)。

**继承关系**：`FileSystem` 不继承任何类。

## 构造函数

不能用 `new` 创建：`new FileSystem()` 抛 `TypeError`，信息是 `Illegal constructor: FileSystem is created by the system, not by new`。唯一的实例从 [`application.fileSystem`](application/filesystem.md) 拿到。

## 实例属性

四个目录的绝对路径，末尾不带 `/`。值在 App 运行期间不变。

| 属性 | 说明 |
| --- | --- |
| [`files`](file-system/files.md) <small>只读</small> | App 自己的文件。系统不会删，默认进入备份 |
| [`noBackupFiles`](file-system/nobackupfiles.md) <small>只读</small> | 不进入备份的文件。系统不会删 |
| [`cache`](file-system/cache.md) <small>只读</small> | 能重新得到的内容。手机存储空间不够时系统会删 |
| [`assets`](file-system/assets.md) <small>只读</small> | 项目的 `assets/` 在安装包里的位置，固定是 `'/android_asset/app'`。只能读 |

## 实例方法

所有方法的路径参数必须是非空字符串，并且以 `/` 开头。不是时方法**当场抛** `TypeError`，不返回 `Promise`：

- 不是字符串或者是空串：`<方法名>: path must be a non-empty string`，比如 `readText: path must be a non-empty string`。
- 不以 `/` 开头：`<方法名>: path must be absolute (start with '/'), got '<路径>'`，比如 `readText: path must be absolute (start with '/'), got 'notes/a.txt'`。

读和写：

| 方法 | 说明 |
| --- | --- |
| [`readText()`](file-system/readtext.md) | 按 UTF-8 读出整个文件的文本 |
| [`readBytes()`](file-system/readbytes.md) | 读出整个文件的字节 |
| [`writeText()`](file-system/writetext.md) | 按 UTF-8 写入文本，替换整个文件 |
| [`writeBytes()`](file-system/writebytes.md) | 写入一个 `Blob` 里的字节，替换整个文件 |

目录和文件管理：

| 方法 | 说明 |
| --- | --- |
| [`exists()`](file-system/exists.md) | 路径上有没有文件或目录 |
| [`stat()`](file-system/stat.md) | 大小、是不是目录、最后修改的时间 |
| [`makeDirectory()`](file-system/makedirectory.md) | 建目录，中间各层一起建 |
| [`readDirectory()`](file-system/readdirectory.md) | 目录里各项的名字 |
| [`remove()`](file-system/remove.md) | 删除文件，或者删除目录连同里面的全部内容 |
| [`move()`](file-system/move.md) | 移动或改名 |
| [`copy()`](file-system/copy.md) | 复制文件或目录 |

## 路径

路径是绝对路径的字符串，用目录属性加上 `/` 和文件名拼出来：

```js
const fs = application.fileSystem;
const path = fs.files + '/notes/今天.txt';
console.log(path.startsWith('/'));
```

**结果**：控制台输出 `true`。`path` 是 `files` 目录下 `notes` 子目录里 `今天.txt` 的绝对路径。文件名和目录名可以用中文。

- 目录属性末尾不带 `/`，拼的时候自己加。
- 路径里可以有 `..`，按通常的规则往上一级。
- 路径指到 App 的目录之外、App 没有权限的地方时，操作被拒绝，`name` 是 `'NotAllowedError'`：比如往 `/data/acceptance.txt` 写。
- 存文件的位置时，只存目录属性后面的那一段（比如 `'/notes/今天.txt'`），用的时候再和目录属性拼起来。目录的绝对路径在 Pixel 6（Android 17）上是 `/data/user/0/<包名>/files` 这样的形式，代码不要依赖它的样子。

App 的进程结束后重新打开，`files` 里的文件还在。用户卸载 App 时，前三个目录里的文件跟着 App 一起删掉。

## 出错时得到什么

操作失败时 `Promise` 被拒绝，拒绝的值是一个 [`DOMException`](dom-exception.md)（类型定义里叫 `FileSystemError`）：

| 属性 | 类型 | 含义 |
| --- | --- | --- |
| `name` | `string` | 出了什么错，取值见下表。用它判断 |
| `message` | `string` | `<方法名>: <说明>: <路径>`，比如 `readText: no such file or directory: /data/user/0/com.example.shop/files/a.txt`。路径是方法的第一个参数。只适合打日志 |
| `code` | `number` | `name` 对应的 Web 老数字码，比如 `'NotFoundError'` 是 `8`。见 [`DOMException`](dom-exception.md#运行时给出的名字) |
| `cause` | `Error` | Java 抛的异常：`cause.name` 是异常的类名（比如 `'NoSuchFileException'`），`cause.message` 是 Java 给的说明 |

`name` 的取值：

| `name` | 什么时候 | `message` 里的说明 |
| --- | --- | --- |
| `'NotFoundError'` | 文件或目录不存在；写文件时上一级目录不存在 | `no such file or directory` |
| `'NotAllowedError'` | 没有读或写的权限 | `permission denied` |
| `'InvalidModificationError'` | 目标位置已经有东西：`move()`、`copy()` 的目标，`makeDirectory()` 的位置上是一个文件 | `something already exists at the destination` |
| `'NoModificationAllowedError'` | 往 [`assets`](file-system/assets.md) 里写、删、移动 | `read-only` |
| `'TypeMismatchError'` | 路径的种类不对：把文件当目录列，文件名里有 `\0` | `not the expected kind of path` |
| `'QuotaExceededError'` | 手机存储空间满了 | `no space left on the device` |
| `'OperationError'` | 以上都不是。这时看 `cause.name` | `failed` |

前五行对应的 `cause.name` 分别是 `NoSuchFileException`（读 `assets` 里没有的文件时是 `FileNotFoundException`）、`AccessDeniedException`、`FileAlreadyExistsException`、`ReadOnlyFileSystemException`、`NotDirectoryException` 或 `InvalidPathException`。

```js
async function readMissing() {
  const fs = application.fileSystem;
  try {
    await fs.readText(fs.files + '/没有这个.txt');
  } catch (err) {
    const e = /** @type {FileSystemError} */ (err);
    console.log(e.name, e.code, e.cause.name);
  }
}
readMissing();
```

**结果**：控制台输出 `NotFoundError 8 NoSuchFileException`。

## 文件大小

读和写都是整个文件一次完成：读的方法把整个文件读进内存，写入的内容也要先整个在内存里，所以能处理的文件大小受可用内存限制。

写入先写进同一个目录里的一个临时文件，写完再换成目标文件，所以写到一半出错时原来的文件不变。

## 示例

下面的代码把一条笔记存进 `files` 目录，再读回来。文件读写不涉及界面，这段代码直接写在 `main.js` 的顶层就能运行。

```js
const fs = application.fileSystem;

async function main() {
  // 1. 拼出目录和文件的路径
  const dir = fs.files + '/notes';
  const path = dir + '/first.txt';

  // 2. 先建目录。已经有了也不报错
  await fs.makeDirectory(dir);

  // 3. 写入文本
  await fs.writeText(path, '你好 Nacre');

  // 4. 读回来
  const text = await fs.readText(path);
  console.log('内容:', text);

  // 5. 查文件信息
  const info = await fs.stat(path);
  console.log('大小:', info.size, '字节');
}

main().catch((err) => {
  console.log('出错:', String(err));
});
```

**结果**

- 控制台输出 `内容: 你好 Nacre`。
- 接着输出 `大小: 12 字节`。两个汉字各占 3 字节，其余 6 个字符各占 1 字节。
- App 的进程结束后再打开，`files/notes/first.txt` 还在。

## 对应的 Android API

| Java | JS |
| --- | --- |
| `context.getFilesDir()` | `fs.files` |
| `context.getNoBackupFilesDir()` | `fs.noBackupFiles` |
| `context.getCacheDir()` | `fs.cache` |
| `context.getAssets().open("app/…")` | `await fs.readBytes(fs.assets + '/…')` |
| `Files.readAllBytes(path)` 再按 UTF-8 解码 | `await fs.readText(path)` |
| `Files.readAllBytes(path)` | `await fs.readBytes(path)` |
| `Files.write(path, text.getBytes(UTF_8))` | `await fs.writeText(path, text)` |
| `Files.write(path, bytes)` | `await fs.writeBytes(path, blob)` |
| `Files.exists(path)` | `await fs.exists(path)` |
| `Files.readAttributes(path, BasicFileAttributes.class)` | `await fs.stat(path)` |
| `Files.createDirectories(path)` | `await fs.makeDirectory(path)` |
| `Files.newDirectoryStream(path)` | `await fs.readDirectory(path)` |
| `Files.delete(path)`，目录要先删里面的 | `await fs.remove(path)`，目录连里面的一起删 |
| `Files.move(from, to)` | `await fs.move(from, to)` |
| `Files.copy(from, to)`，目录只建一个空目录 | `await fs.copy(from, to)`，目录连里面的一起复制 |
| 抛 `IOException` | `Promise` 被拒绝，拒绝的是 `DOMException`，Java 的异常在 `err.cause` 上：`err.cause.name` 是它的类名 |

Java 的这些方法在调用的线程上同步执行；这里都在后台的线程上执行，返回 `Promise`。

## 参见

- [读写文件](../guides/files.md)：选哪个目录、存 JSON、缓存下载的图片、按错误类别处理
- [`application.fileSystem`](application/filesystem.md)：从哪里拿到它
- [`Blob`](blob.md)：`writeBytes()` 收的值
- [`SharedPreferences`](shared-preferences.md)：设置和少量状态放那里
