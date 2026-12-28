---
type: reference
native: android.graphics.Typeface
---

# `Typeface`

**`Typeface`** 表示不可变字体对象，包含字体族、字重和斜体样式，可赋给 [`TextView.typeface`](text-view.md) 或 [`TypefaceSpan`](typeface-span.md)。

**继承关系**：没有父类。

怎么在界面里使用字体与字重，见指南[显示文字](../guides/text.md)。

## 构造函数

不能用 `new` 创建。`new Typeface()` 抛 `TypeError`，须通过静态属性或静态方法获取。

## 静态属性

| 常量 | 说明 |
| --- | --- |
| `Typeface.DEFAULT` <small>只读</small> | 系统默认字体 |
| `Typeface.SANS_SERIF` <small>只读</small> | 系统无衬线字体 |
| `Typeface.SERIF` <small>只读</small> | 系统衬线字体 |
| `Typeface.MONOSPACE` <small>只读</small> | 系统等宽字体 |

## 静态方法

| 方法 | 说明 |
| --- | --- |
| `Typeface.create(family, options?)` | 基于 `Typeface`、字体族字符串（如 `'sans-serif'`、`'serif'`、`'monospace'`）或 `null` 创建字体；`options` 支持 `{ weight, italic }`，其中 `weight` 为 `1..1000` 整数（超范围抛 `RangeError`，非整数抛 `TypeError`） |
| `Typeface.createFromAsset(path)` | 从项目 `assets/` 目录读取字体文件（如 `'fonts/tall.ttf'`）；空字符串抛 `TypeError` |
| `Typeface.createFromFile(path)` | 按绝对路径（以 `'/'` 开头）读取本地字体文件；传相对路径抛 `TypeError` |

## 实例属性

| 属性 | 说明 |
| --- | --- |
| `weight` <small>只读</small> | 字重整数（`1..1000`） |
| `isItalic` <small>只读</small> | 是否为斜体 |

## 示例

```js
const boldSerif = Typeface.create(Typeface.SERIF, { weight: 700, italic: true });
console.log(boldSerif.weight, boldSerif.isItalic); // 700 true

const custom = Typeface.createFromAsset('fonts/tall.ttf');
tv.typeface = custom;
```

## 对应的 Android API

`android.graphics.Typeface`。

## 参见

- [`TextView`](text-view.md)
- [`TypefaceSpan`](typeface-span.md)
- [显示文字](../guides/text.md)
