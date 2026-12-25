---
type: reference
native: "android.graphics.Typeface#createFromAsset"
---

# `Typeface.createFromAsset()` 静态方法

**`Typeface.createFromAsset()`** 静态方法读项目 `assets/` 目录里的一个字体文件，返回它的 [`Typeface`](../typeface.md)。

## 语法

```
Typeface.createFromAsset(path)
```

### 参数

**`path`**

字符串，字体文件相对于项目 `assets/` 目录的路径。文件在 `<项目>/assets/fonts/brand.ttf` 时写 `'fonts/brand.ttf'`。文件是 TrueType（`.ttf`）或 OpenType（`.otf`）字体。别的类型的值按 `String()` 转成字符串。

### 返回值

一个 `Typeface`。方法是同步的：直接返回字体，不是 `Promise`。

### 异常

**`TypeError`**

一个参数都没传：`Failed to execute 'createFromAsset' on 'Typeface': 1 argument required, but only 0 present.`

**`Error`**

文件读不出来，比如路径写错、文件不存在：抛一个 `Error`，`name` 是 `'RuntimeException'`。

## 说明

项目的 `assets/` 目录在构建时打包进 App，读字体不需要网络，也不需要页面：在文件顶层就能调用。

推荐在文件顶层读一次，存在变量里，每个要用它的 `TextView` 都写这同一个对象。字体对象不可变，可以同时给任意多个视图用。

要同一个字体的粗体、斜体，以读出来的字体为 `family` 调 [`Typeface.create()`](create.md)。

## 示例

```js
// 文件在项目的 assets/fonts/brand.ttf
const brand = Typeface.createFromAsset('fonts/brand.ttf');

application.addEventListener('activitycreate', (e) => {
  const title = new TextView();
  title.text = 'Nacre';
  title.textSize = 32;
  title.typeface = brand;
  e.activity.contentView = title;
});
```

**效果**：页面上的 `Nacre` 用 `brand.ttf` 里的字体显示。

```js
try {
  Typeface.createFromAsset('fonts/missing.ttf');
} catch (err) {
  console.log(err instanceof Error, err.name);
}
```

**结果**：`assets/fonts/missing.ttf` 不存在时，控制台输出 `true RuntimeException`。

## 对应的 Android API

`Typeface.createFromAsset(AssetManager mgr, String path)`。JS 里不传 `AssetManager`，路径相对于项目的 `assets/` 目录。文件读不出来时 Java 抛的 `RuntimeException` 原样交给 JS，`name` 是它的类名。

## 参见

- [`Typeface.create()`](create.md)：以读出来的字体为基础换粗细、斜体
- [`TextView`：`typeface`](../text-view/typeface.md)：把字体写进文字
- [显示文字](../../guides/text.md)
