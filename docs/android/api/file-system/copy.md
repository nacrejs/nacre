---
type: reference
native: "java.nio.file.Files#copy"
---

# `FileSystem`：`copy()` 方法

**`copy()`** 方法把一个文件或目录复制到另一个位置。目录连同里面的全部内容一起复制。

## 语法

```
copy(from, to)
```

### 参数

**`from`**

要复制的文件或目录的绝对路径，以 `/` 开头的非空字符串。可以是 [`assets`](assets.md) 里的文件或目录。

**`to`**

复制到的位置的绝对路径，包括新的名字，以 `/` 开头的非空字符串。不是「复制到哪个目录里」：要把 `a.txt` 复制进 `dir`，写 `dir + '/a.txt'`。

两个路径见[路径](../file-system.md#路径)。

### 返回值

`Promise<void>`，复制完时兑现成 `undefined`。

- 复制完 `from` 还在，`to` 是一份同样的内容。
- 目录连同里面的文件和子目录一起复制，空的子目录也复制。
- **不覆盖**：`to` 上已经有东西时被拒绝，`name` 是 `'InvalidModificationError'`。要替换，先 [`remove()`](remove.md) 掉 `to`。
- 能从 `assets` 里复制出来，文件和目录都行；`to` 在 `assets` 里时被拒绝，`name` 是 `'NoModificationAllowedError'`。
- 复制目录时中途出错，已经复制过去的部分留在 `to`，不会撤回。
- 其他失败的情况见[出错时得到什么](../file-system.md#出错时得到什么)。

### 异常

**`TypeError`**

当场抛出，不返回 `Promise`：

- `from` 或 `to` 不是字符串，或者是空串：`copy: path must be a non-empty string`。
- `from` 或 `to` 不以 `/` 开头：`copy: path must be absolute (start with '/'), got '<路径>'`。

## 示例

```js
async function backup() {
  const fs = application.fileSystem;
  const dir = fs.files + '/notes';
  await fs.makeDirectory(dir);
  await fs.writeText(dir + '/a.txt', '笔记');
  const target = fs.cache + '/notes-backup';
  if (await fs.exists(target)) await fs.remove(target);
  await fs.copy(dir, target);
  console.log(await fs.readText(target + '/a.txt'));
}
backup();
```

**结果**：控制台输出 `笔记`。`notes` 目录整个复制到了 `cache/notes-backup`。

## 对应的 Android API

`Files.copy(from, to)`，不带 `REPLACE_EXISTING`，所以不覆盖。Java 的 `copy` 复制目录时只建一个空目录，这里遍历目录把里面的一起复制。从 `assets` 复制时用 `AssetManager.open()` 读。Java 同步执行，这里在后台执行，返回 `Promise`。

## 参见

- [`move()`](move.md)：移动，原来的不留
- [`assets`](assets.md)：从项目带的文件复制出一份能改的
