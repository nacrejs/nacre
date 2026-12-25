---
type: reference
native: "java.nio.file.Files#newDirectoryStream"
---

# `FileSystem`：`readDirectory()` 方法

**`readDirectory()`** 方法列出一个目录里各项的名字。

## 语法

```
readDirectory(path)
```

### 参数

**`path`**

目录的绝对路径，以 `/` 开头的非空字符串。见[路径](../file-system.md#路径)。可以是 [`assets`](assets.md) 里的目录，包括 `assets` 本身。

### 返回值

`Promise<string[]>`，兑现成名字的数组。

- 只有名字，不带路径。要完整的路径，自己拼：`dir + '/' + name`。
- 只列这一层，文件和子目录都列出来；不往子目录里面列。
- 顺序不固定，要按顺序用，自己排序。
- 空目录兑现成空数组。
- `path` 是一个文件时被拒绝，`name` 是 `'TypeMismatchError'`。
- `path` 不存在时被拒绝，`name` 是 `'NotFoundError'`。
- 其他失败的情况见[出错时得到什么](../file-system.md#出错时得到什么)。

### 异常

**`TypeError`**

当场抛出，不返回 `Promise`：

- `path` 不是字符串，或者是空串：`readDirectory: path must be a non-empty string`。
- `path` 不以 `/` 开头：`readDirectory: path must be absolute (start with '/'), got '<路径>'`。

## 示例

```js
async function list() {
  const fs = application.fileSystem;
  const dir = fs.files + '/list-demo';
  await fs.makeDirectory(dir + '/b');
  await fs.writeText(dir + '/t.txt', '内容');
  const names = await fs.readDirectory(dir);
  console.log(names.slice().sort().join(','));
}
list();
```

**结果**：第一次运行时控制台输出 `b,t.txt`。子目录 `b` 和文件 `t.txt` 都列出来了。

## 对应的 Android API

`Files.newDirectoryStream(path)`，取每一项的 `getFileName()`；`assets` 里的目录是 `AssetManager.list()`。Java 同步执行，这里在后台列，返回 `Promise`。

## 参见

- [`stat()`](stat.md)：分辨每一项是文件还是目录
- [列出目录里的内容](../../guides/files.md#列出目录里的内容)
