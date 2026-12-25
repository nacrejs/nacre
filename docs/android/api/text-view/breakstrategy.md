---
type: reference
native: "android.widget.TextView#setBreakStrategy"
---

# `TextView`：`breakStrategy` 属性

**`breakStrategy`** 属性表示文字排成多行时，怎样决定在哪里换行。

## 值

下面的字符串之一：

| 取值 | 效果 |
| --- | --- |
| `'simple'` | 一行一行往下排，每行排到放不下再换行。改了后面的文字，前面已经排好的行一般不变，适合用户正在输入的文字 |
| `'highQuality'` | 看整段文字来定在哪里换行，让各行的长短更整齐 |
| `'balanced'` | 让各行的长度尽量接近 |

- 可读：是。
- 可写：是。视图自由时也能写。
- 默认值：`'simple'`，`TextView` 和 [`EditText`](../edit-text.md) 都是。
- 自动断字（一个词拆在两行，前一行末尾加连字符）还要写 [`hyphenationFrequency`](hyphenationfrequency.md)。`'highQuality'` 和 `'balanced'` 照它断字；`'simple'` 只在一个词一整行都放不下时才断。
- 它管的是在哪些可以换行的地方里挑哪几处。哪些地方可以换行，由 [`lineBreakStyle`](linebreakstyle.md) 和 [`lineBreakWordStyle`](linebreakwordstyle.md) 决定。

### 写错时

写入表里没有的名字：不抛异常，控制台输出一条警告，列出全部可用的名字，值不变：

```
[Nacre] breakStrategy has no value "fast"; expected one of: simple / highQuality / balanced, ignored
```

## 示例

```js
const article = new TextView();
article.text = 'Typography on small screens needs careful line breaking, especially for long words.';
article.breakStrategy = 'balanced';
console.log(article.breakStrategy);
```

**结果**：控制台输出 `balanced`。放进页面、排成多行后，各行的长度接近。

## 对应的 Android API

`TextView.setBreakStrategy(int)` 和 `getBreakStrategy()`。`Layout.BREAK_STRATEGY_HIGH_QUALITY` 写成 `'highQuality'`，其余同理。

Java 的文档说 `TextView` 默认是 `BREAK_STRATEGY_HIGH_QUALITY`，那是系统主题的默认样式给的。Nacre 的 `TextView` 建出来不带这份样式，在 Pixel 6（Android 17）上实测是 `BREAK_STRATEGY_SIMPLE`，所以默认值是 `'simple'`。

## 参见

- [`hyphenationFrequency`](hyphenationfrequency.md)：自动断字
- [`justificationMode`](justificationmode.md)：两端对齐
- [`lineBreakStyle`](linebreakstyle.md)：中文、日文换行守多严的规则
