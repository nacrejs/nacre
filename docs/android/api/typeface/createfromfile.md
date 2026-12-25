---
type: reference
native: "android.graphics.Typeface#createFromFile"
---

# `Typeface.createFromFile()` 静态方法

**`Typeface.createFromFile()`** 静态方法读手机上的一个字体文件，返回它的 [`Typeface`](../typeface.md)。用来读 App 运行时才拿到的字体，比如从网络下载、存在 [`application.fileSystem`](../file-system.md) 的目录里的字体。

## 语法

```
Typeface.createFromFile(path)
```

### 参数

**`path`**

字符串，字体文件的绝对路径，以 `/` 开头，用 `application.fileSystem` 的目录属性拼出来，见[路径](../file-system.md#路径)。文件是 TrueType（`.ttf`）或 OpenType（`.otf`）字体。别的类型的值按 `String()` 转成字符串，`null` 和 `undefined` 得到空字符串。

### 返回值

一个 `Typeface`。方法是同步的：直接返回字体，不是 `Promise`。

### 异常

**`TypeError`**

- 一个参数都没传：`Failed to execute 'createFromFile' on 'Typeface': 1 argument required, but only 0 present.`
- 路径不以 `/` 开头：`createFromFile: path must be absolute (start with '/'), got 'fonts/brand.ttf'`。

**`Error`**

文件不存在：抛一个 `Error`，`name` 是 `'RuntimeException'`，`message` 是 `Font asset not found ` 后面接着路径。

## 说明

- 文件在、但不是字体时不抛异常：返回一个 `Typeface`，用它的文字画成系统默认的字体。
- 项目 `assets/` 里的字体用 [`Typeface.createFromAsset()`](createfromasset.md) 读。[`application.fileSystem.assets`](../file-system/assets.md) 拼出来的路径不是手机上真的文件，传给这个方法读不到，抛 `RuntimeException`。
- 推荐读一次，存在变量里，每个要用它的 `TextView` 都写这同一个对象。字体对象不可变，可以同时给任意多个视图用。
- 要同一个字体的粗体、斜体，以读出来的字体为 `family` 调 [`Typeface.create()`](create.md)。

## 示例

```js
async function loadBrandFont() {
  const fs = application.fileSystem;
  const path = fs.files + '/brand.ttf';
  if (!(await fs.exists(path))) {
    const response = await fetch('https://example.com/fonts/brand.ttf');
    if (!response.ok) throw new Error('download failed: ' + response.status);
    await fs.writeBytes(path, await response.blob());
  }
  return Typeface.createFromFile(path);
}

application.addEventListener('activitycreate', async (e) => {
  const title = new TextView();
  title.text = 'Nacre';
  title.textSize = 32;
  e.activity.contentView = title;
  title.typeface = await loadBrandFont();
});
```

**效果**

- 第一次打开 App 时，下载字体存进 `files` 目录；以后再打开，直接读这个文件。
- 字体读出来之后，页面上的 `Nacre` 换成 `brand.ttf` 里的字体。

```js
try {
  Typeface.createFromFile(application.fileSystem.files + '/missing.ttf');
} catch (err) {
  if (err instanceof Error) console.log(err.name);
}
```

**结果**：`files` 目录里没有 `missing.ttf` 时，控制台输出 `RuntimeException`。

## 对应的 Android API

`Typeface.createFromFile(String path)` 和 `createFromFile(File file)`。这里收路径的字符串，必须是绝对路径。文件不存在时 Java 抛的 `RuntimeException` 原样交给 JS，`name` 是它的类名。

## 参见

- [`Typeface.createFromAsset()`](createfromasset.md)：读项目 `assets/` 里的字体
- [`Typeface.create()`](create.md)：以读出来的字体为基础换粗细、斜体
- [`TextView`：`typeface`](../text-view/typeface.md)：把字体写进文字
- [读写文件](../../guides/files.md)
