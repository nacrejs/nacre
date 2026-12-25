---
type: reference
native: "android.widget.TextView#setLineBreakStyle"
---

# `TextView`：`lineBreakStyle` 属性

**`lineBreakStyle`** 属性表示换行时守多严的规则。这组规则管的是哪些字能放在一行的开头，差别主要在中文、日文里：比如小写的假名「っ」「ゃ」、长音符号「ー」能不能出现在行首。规则越严，能换行的地方越少。

> **注意**：从 Android 13 起才有这个属性。Android 11、12 上视图没有它，`'lineBreakStyle' in label` 是 `false`，给它赋值不报错，也不起作用。用之前先判断。

## 值

下面的字符串之一：

| 取值 | 效果 |
| --- | --- |
| `'none'` | 不用这组规则 |
| `'loose'` | 最宽松的规则，能换行的地方最多。适合很短的行 |
| `'normal'` | 最常用的规则 |
| `'strict'` | 最严的规则 |
| `'noBreak'` | 不自动换行。一行实在放不下时，为了不把字截掉，还是会在两个字之间换行。Android 15 起才有 |
| `'auto'` | 按文字的语言（[`textLocales`](textlocales.md)）选规则。在 Android 15 上，语言里有日文时等于 `'strict'`，否则等于 `'none'`。Android 15 起才有 |

- 可读：是。
- 可写：是。视图自由时也能写。
- 默认值：`'none'`。
- `'noBreak'`、`'auto'` 在 Android 13、14 上没有，写它们算写错。
- 它决定哪些地方可以换行；在这些地方里挑哪几处换行，由 [`breakStrategy`](breakstrategy.md) 决定。

### 写错时

写入这个系统上没有的名字：不抛异常，控制台输出一条警告，列出全部可用的名字，值不变。Android 15 起是：

```
[Nacre] lineBreakStyle has no value "tight"; expected one of: none / loose / normal / strict / noBreak / auto, ignored
```

Android 13、14 上的警告只列出前四个名字。`'unspecified'` 也是写错，不是一个取值。

## 示例

```js
const note = new TextView();
note.text = 'ちょっと待ってください。ラーメンを食べに行きましょう。';
note.textLocales = ['ja-JP'];
if ('lineBreakStyle' in note) {
  note.lineBreakStyle = 'strict';
  console.log(note.lineBreakStyle);
}
```

**结果**：Android 13 起控制台输出 `strict`，更老的系统上什么都不输出。放进页面、排成多行后，「っ」「ー」这些字不出现在行首。

## 对应的 Android API

`TextView.setLineBreakStyle(int)` 和 `getLineBreakStyle()`（Android 13 起）。`LineBreakConfig.LINE_BREAK_STYLE_NO_BREAK` 写成 `'noBreak'`，其余同理。`LINE_BREAK_STYLE_UNSPECIFIED`（没有指定）没有对应的取值。

## 参见

- [`lineBreakWordStyle`](linebreakwordstyle.md)：日文、韩文在词组之间换行
- [`textLocales`](textlocales.md)：文字的语言
- [`breakStrategy`](breakstrategy.md)：在可以换行的地方里挑哪几处
