---
type: reference
native: "android.graphics.Typeface#create"
---

# `Typeface.create()` 静态方法

**`Typeface.create()`** 静态方法按字体族、粗细和斜体返回一个 [`Typeface`](../typeface.md)。

## 语法

```
Typeface.create(family)
Typeface.create(family, { weight, italic })
```

### 参数

**`family`**

拿哪个字体族，下面三种之一：

- 一个 `Typeface`：以这个字体为基础，换掉 options 里给了的那几项。
- 字体族的名字，字符串，比如 `'sans-serif'`、`'serif'`、`'monospace'`。别的类型的值按 `String()` 转成字符串。
- `null`：系统默认的字体族。`undefined` 也是。

**`options.weight`**

可选。粗细，1 到 1000 的整数，400 是常规，700 是粗体。小数向零取整。不给时照 `family` 自己的粗细。

**`options.italic`**

可选。是不是斜体，布尔值，按真假值转换。不给时照 `family` 自己的。

整个 options 是 `null` 或 `undefined` 时等于空对象。

### 返回值

一个 `Typeface`。

- `weight` 是给的那个数，`isItalic` 是给的那个值；没给的照 `family`。
- `family` 是 `Typeface`、`weight` 和 `italic` 都没给时，返回的就是 `family` 本身：`Typeface.create(Typeface.SERIF) === Typeface.SERIF` 是 `true`。
- `family` 是名字、两项都没给时，返回这个字体族的常规字体。比如 `Typeface.create('serif')` 的 `weight` 是 `400`。

### 异常

**`TypeError`**

- 一个参数都没传：`Failed to execute 'create' on 'Typeface': 1 argument required, but only 0 present.`
- 第二个参数不是对象，比如传了字符串 `'bold'`：`Failed to execute 'create': parameter 2 is not of type 'object'.`
- `weight` 不是有限的数：`create: expected a finite number, got "abc"`。

**`RangeError`**

`weight` 取整之后不在 1 到 1000 之间：`Failed to execute 'create' on 'Typeface': weight 1001 is out of range [1, 1000]`。

## 说明

返回的字体对象不可变。要同一个字体的几种粗细，各调一次 `create()`。

拿到的 `Typeface` 不属于任何视图和页面，可以存在变量里，写进任意多个 `TextView`。

## 示例

```js
const bold = Typeface.create(null, { weight: 700 });
const serifItalic = Typeface.create('serif', { italic: true });
const boldItalic = Typeface.create(bold, { italic: true });
console.log(bold.weight, serifItalic.weight, serifItalic.isItalic, boldItalic.weight, boldItalic.isItalic);
```

**结果**：控制台输出 `700 400 true 700 true`。没给的那一项照 `family`：`serifItalic` 沿用衬线字体族的 400，`boldItalic` 沿用 `bold` 的 700。

```js
const title = new TextView();
title.text = '标题';
title.typeface = Typeface.create(null, { weight: 700 });
```

**效果**：放进页面后，`title` 用系统默认字体族的粗体显示。

```js
try {
  Typeface.create(null, { weight: 1200 });
} catch (err) {
  console.log(String(err));
}
```

**结果**：控制台输出 `RangeError: Failed to execute 'create' on 'Typeface': weight 1200 is out of range [1, 1000]`。

## 对应的 Android API

`Typeface.create(Typeface family, int weight, boolean italic)`、`Typeface.create(Typeface family, int style)` 和 `Typeface.create(String familyName, int style)`。Java 的几个重载在 JS 里合成一个：`family` 收 `Typeface` 或名字；`style` 的 `BOLD`、`ITALIC` 改成 options 的 `weight` 和 `italic`，没给的那一项照 `family`，不用另外读出来再传。

## 参见

- [`Typeface`](../typeface.md#粗细)：粗细的取值
- [`Typeface.DEFAULT`](default.md)、[`Typeface.SERIF`](serif.md)、[`Typeface.MONOSPACE`](monospace.md)：可以拿来当 `family` 的系统字体
- [`TextView`：`typeface`](../text-view/typeface.md)：把字体写进文字
