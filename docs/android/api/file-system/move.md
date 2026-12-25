---
type: reference
native: "java.nio.file.Files#move"
---

# `FileSystem`：`move()` 方法

**`move()`** 方法把一个文件或目录移到另一个位置，也用来改名。

## 语法

```
move(from, to)
```

### 参数

**`from`**

要移动的文件或目录的绝对路径，以 `/` 开头的非空字符串。

**`to`**

移到的位置的绝对路径，包括新的名字，以 `/` 开头的非空字符串。不是「移到哪个目录里」：要把 `a.txt` 移进 `dir`，写 `dir + '/a.txt'`。

两个路径见[路径](../file-system.md#路径)。

### 返回值

`Promise<void>`，移好时兑现成 `undefined`。

- 移好之后 `from` 不在了，内容在 `to`。
- **不覆盖**：`to` 上已经有东西时被拒绝，`name` 是 `'InvalidModificationError'`，两边都不变。要替换，先 [`remove()`](remove.md) 掉 `to`。
- `from` 或 `to` 在 [`assets`](assets.md) 里时被拒绝，`name` 是 `'NoModificationAllowedError'`，`assets` 里的文件还在。要把 `assets` 里的东西拿出来，用 [`copy()`](copy.md)。
- 其他失败的情况见[出错时得到什么](../file-system.md#出错时得到什么)。

### 异常

**`TypeError`**

当场抛出，不返回 `Promise`：

- `from` 或 `to` 不是字符串，或者是空串：`move: path must be a non-empty string`。
- `from` 或 `to` 不以 `/` 开头：`move: path must be absolute (start with '/'), got '<路径>'`。

## 示例

```js
async function rename() {
  const fs = application.fileSystem;
  const from = fs.files + '/draft.txt';
  const to = fs.files + '/final.txt';
  await fs.writeText(from, '定稿');
  if (await fs.exists(to)) await fs.remove(to);
  await fs.move(from, to);
  console.log(await fs.exists(from), await fs.readText(to));
}
rename();
```

**结果**：控制台输出 `false 定稿`。

## 对应的 Android API

`Files.move(from, to)`，不带 `REPLACE_EXISTING`，所以不覆盖。目标已经存在时 Java 抛 `FileAlreadyExistsException`，这里是 `Promise` 被拒绝、`cause.name` 是 `'FileAlreadyExistsException'`。Java 同步执行，这里在后台执行，返回 `Promise`。

## 参见

- [`copy()`](copy.md)：复制，原来的留着
- [复制、移动、删除](../../guides/files.md#复制移动删除)
