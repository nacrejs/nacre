---
type: reference
native: "+[UIImage imageWithContentsOfFile:]"
---

# `UIImage.imageWithContentsOfFile()` 静态方法

**`UIImage.imageWithContentsOfFile()`** 静态方法从设备上的一个文件读取图片。

## 语法

```
UIImage.imageWithContentsOfFile(path, [{ maxPixelSize }])
```

### 参数

**`path`**

字符串。文件的完整绝对路径。目录的路径从[文件读写](../filesystem.md)取得，比如 `application.fileSystem.caches`。不是字符串时按 `String()` 转。

**`options.maxPixelSize`**

可选。正有限数，单位是**像素**（px）。传了之后按这个长边像素上限等比降采样解码，适合读取大尺寸图片或动图文件（动图会逐帧降采样并保留帧动画信息）。

### 返回值

`UIImage`。文件不存在或不是图片时返回 `null`，不抛异常。

只读取真实的文件，不查 Asset Catalog。

### 异常

**`TypeError`**

- 第二个参数传了但不是对象：`imageWithContentsOfFile options must be an object`。
- `options.maxPixelSize` 不是数字：`maxPixelSize must be a number`。

**`RangeError`**

- `options.maxPixelSize` 不是正的有限数（比如 `0`、负数或 `NaN`）：`maxPixelSize must be a positive finite number`。

## 示例

```js
const path = application.fileSystem.caches + '/cover.jpg';
const img = UIImage.imageWithContentsOfFile(path);
console.log(img === null ? '没有这个文件' : img.size.width);
```

**结果**：缓存目录里有 `cover.jpg` 时输出它的宽度，单位 pt；没有时输出 `没有这个文件`。

## 对应的 iOS API

`+[UIImage imageWithContentsOfFile:]`。

## 参见

- [文件读写](../filesystem.md)
- [显示图片](../../guides/images.md)：先下载保存、以后从文件读的写法
