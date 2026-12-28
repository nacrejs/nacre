---
type: reference
native: android.content.res.AssetManager
---

# `FileSystem`：`assets` 属性

**`assets`** 只读属性是项目的 `assets/` 目录在安装包里的位置。用它拼出路径，就能用 `FileSystem` 的方法读项目里带的文件。

## 值

字符串，固定是 `'/android_asset/app'`。

- 可读：是。
- 可写：否。给它赋值抛 `TypeError`。
- 项目的 `assets/` 在 `nacre generate` 时打进安装包，所以改了 `assets/` 里的文件，要重新跑一次 `nacre generate` 再编译。
- 手机上没有这个目录：项目的文件在安装包里，不在磁盘上。只有 `FileSystem` 的方法认这个前缀。

## 能做什么

| 方法 | 在 `assets` 里 |
| --- | --- |
| [`readText()`](readtext.md)、[`readBytes()`](readbytes.md) | 能读 |
| [`exists()`](exists.md) | 能用，文件和目录都认 |
| [`stat()`](stat.md) | 能用。`modified` 是 `null`：安装包里的文件没有修改时间。目录的 `size` 是 `0` |
| [`readDirectory()`](readdirectory.md) | 能列目录，包括 `assets` 本身 |
| [`copy()`](copy.md) | 能从这里复制出去，文件和目录都行 |
| [`writeText()`](writetext.md)、[`writeBytes()`](writebytes.md)、[`makeDirectory()`](makedirectory.md)、[`remove()`](remove.md)、复制进来、[`move()`](move.md) 进出 | 被拒绝，`name` 是 `'NoModificationAllowedError'`，`cause.name` 是 `'ReadOnlyFileSystemException'`。被拒绝之后这里的文件不变 |

- 读一个不存在的文件，`name` 是 `'NotFoundError'`，`cause.name` 是 `'FileNotFoundException'`。
- 路径里的 `..` 照常往上一级：`fs.assets + '/images/../data/hello.txt'` 读的是 `assets/data/hello.txt`。

别的读项目资源的 API 收的是相对 `assets/` 的路径，不加这个前缀：[`Typeface.createFromAsset()`](../typeface.md)、[`AImageDecoder`](../a-image-decoder.md)。

## 示例

项目里有一个文件 `assets/data/hello.txt`，内容是 `你好 assets` 加一个换行。

```js
async function readBundled() {
  const fs = application.fileSystem;
  const path = fs.assets + '/data/hello.txt';
  console.log(JSON.stringify(await fs.readText(path)));
  const info = await fs.stat(path);
  console.log(info.size, info.modified);
}
readBundled();
```

**结果**：控制台输出 `"你好 assets\n"`，然后输出 `14 null`。两个汉字各占 3 字节，其余 8 个字符各占 1 字节。

要改项目里带的文件，先复制到能写的目录：

```js
async function copyDefaults() {
  const fs = application.fileSystem;
  const target = fs.files + '/data';
  if (!(await fs.exists(target))) {
    await fs.copy(fs.assets + '/data', target);
  }
  console.log((await fs.readDirectory(target)).join(','));
}
copyDefaults();
```

**结果**：第一次运行时把 `assets/data` 整个复制到 `files/data`，控制台输出 `hello.txt`。之后 `files/data` 里的文件可以改。

## 对应的 Android API

`Context.getAssets()` 拿到的 `AssetManager`：`open("app/data/hello.txt")`、`list("app/data")`。项目的 `assets/` 放在安装包 `assets/` 下的 `app/` 里。这里不暴露 `AssetManager`，用一个固定的路径前缀让 `FileSystem` 的方法去读。

## 参见

- [`copy()`](copy.md)：从这里复制出来
- [读写文件](../../guides/files.md)
