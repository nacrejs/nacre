---
type: reference
native: "android.widget.TextView#setLineBreakWordStyle"
---

# `TextView`：`lineBreakWordStyle` 属性

**`lineBreakWordStyle`** 属性表示日文、韩文的文字换行时，是在任意两个字之间换行，还是只在词组之间换行。词组是几个字合在一起表达一个意思的单位，在词组之间换行，一个词组不会被拆在两行。

> **注意**：从 Android 13 起才有这个属性。Android 11、12 上视图没有它，`'lineBreakWordStyle' in label` 是 `false`，给它赋值不报错，也不起作用。用之前先判断。

## 值

下面的字符串之一：

| 取值 | 效果 |
| --- | --- |
| `'none'` | 不按词组换行 |
| `'phrase'` | 在词组之间换行。文字的语言不支持按词组换行时没有效果 |
| `'auto'` | 按文字的语言（[`textLocales`](textlocales.md)）和行数选。在 Android 15 上：语言里有韩文时等于 `'phrase'`；有日文、并且排出来不到 5 行时等于 `'phrase'`；其余等于 `'none'`。Android 15 起才有 |

- 可读：是。
- 可写：是。视图自由时也能写。
- 默认值：`'none'`。
- 支不支持按词组换行，看文字的语言：[`textLocales`](textlocales.md) 写的语言，没写时是系统的语言。
- `'auto'` 在 Android 13、14 上没有，写它算写错。

### 写错时

写入这个系统上没有的名字：不抛异常，控制台输出一条警告，列出全部可用的名字，值不变。Android 15 起是：

```
[Nacre] lineBreakWordStyle has no value "word"; expected one of: none / phrase / auto, ignored
```

Android 13、14 上的警告只列出 `none / phrase`。

## 示例

```js
const title = new TextView();
title.text = '新しい機能のお知らせ：今日から使えます';
title.textSize = 24;
title.textLocales = ['ja-JP'];
if ('lineBreakWordStyle' in title) {
  title.lineBreakWordStyle = 'phrase';
  console.log(title.lineBreakWordStyle);
}
```

**结果**：Android 13 起控制台输出 `phrase`，更老的系统上什么都不输出。放进页面、一行放不下时，在词组之间换行，没有词组被拆在两行。

## 对应的 Android API

`TextView.setLineBreakWordStyle(int)` 和 `getLineBreakWordStyle()`（Android 13 起）。`LineBreakConfig.LINE_BREAK_WORD_STYLE_PHRASE` 写成 `'phrase'`，其余同理。`LINE_BREAK_WORD_STYLE_UNSPECIFIED`（没有指定）没有对应的取值。

## 参见

- [`lineBreakStyle`](linebreakstyle.md)：哪些字能放在行首
- [`textLocales`](textlocales.md)：文字的语言
