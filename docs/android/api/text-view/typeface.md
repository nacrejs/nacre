---
type: reference
native: "android.widget.TextView#setTypeface"
---

# `TextView`：`typeface` 属性

**`typeface`** 属性是画文字用的字体：哪个字体族、多粗、是不是斜体。

## 值

一个 [`Typeface`](../typeface.md)，或者 `null`。

- 可读：是。读回的就是写进去的那个对象，可以用 `===` 比较。
- 可写：是。视图自由时也能写。
- 默认值：[`Typeface.DEFAULT`](../typeface/default.md)。
- `null`：系统默认的字体。读回 `null`。
- 字体对象不可变。要换粗细或斜体，用 [`Typeface.create()`](../typeface/create.md) 拿一个新的字体，再写进来。
- 同一个 `Typeface` 可以同时写进很多个视图。
- 换了字体之后，[`fontVariationSettings`](fontvariationsettings.md) 写的可变字体的轴、[`lineHeight`](lineheight.md)、[`firstBaselineToTopHeight`](firstbaselinetotopheight.md) 和 [`lastBaselineToBottomHeight`](lastbaselinetobottomheight.md) 保持写进去的值，不需要重写。

### 写错时

不是 `Typeface` 也不是 `null`：抛 `TypeError`，值不变。比如写字体族的名字 `'serif'`，报错是 `typeface: expected a Typeface, got "serif"`。字体族的名字要先交给 `Typeface.create()`：`Typeface.create('serif')`。

## 示例

```js
const title = new TextView();
title.text = '标题';
const bold = Typeface.create(null, { weight: 700 });
title.typeface = bold;
console.log(title.typeface === bold);
```

**结果**：控制台输出 `true`。放进页面后，标题用系统默认字体族的粗体显示。

```js
const code = new TextView();
code.text = 'const answer = 42;';
code.typeface = Typeface.MONOSPACE;
code.typeface = null;
console.log(code.typeface);
```

**结果**：控制台输出 `null`。`code` 回到系统默认的字体。

## 对应的 Android API

`TextView.setTypeface(Typeface)` 和 `getTypeface()`。Java 的 `setTypeface(Typeface, int style)` 在 JS 里写成 `tv.typeface = Typeface.create(tf, { weight, italic })`：粗细和斜体是字体自己的，不是视图的。

## 参见

- [`Typeface`](../typeface.md)：字体对象从哪里拿
- [`fontVariationSettings`](fontvariationsettings.md)：可变字体的轴
- [显示文字](../../guides/text.md)
