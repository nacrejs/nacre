---
type: reference
native: "android.widget.TextView#setHyphenationFrequency"
---

# `TextView`：`hyphenationFrequency` 属性

**`hyphenationFrequency`** 属性表示换行时自动断字的多少。断字是把一个放不下的词拆在两行，前一行末尾加连字符 `-`。

## 值

下面的字符串之一：

| 取值 | 效果 |
| --- | --- |
| `'none'` | 不自动断字。一个词比一整行还宽、没有别处可以换行时，也可能从词的中间断开 |
| `'normal'` | 少量断字，适合短句、聊天消息 |
| `'full'` | 尽量断字，让有限的屏幕放下更多的字，适合大段正文 |
| `'normalFast'` | 和 `'normal'` 一样多，用更快的算法，连字符周围的一些排版细节（比如字距调整）不做。Android 13 起才有 |
| `'fullFast'` | 和 `'full'` 一样多，用更快的算法，同样不做那些细节。Android 13 起才有 |

- 可读：是。
- 可写：是。视图自由时也能写。
- 默认值：`'none'`。
- 要配合 [`breakStrategy`](breakstrategy.md) 是 `'highQuality'` 或 `'balanced'`。`breakStrategy` 是 `'simple'`（默认）时，只在一个词一整行都放不下时才断字。
- 按文字的语言（[`textLocales`](textlocales.md)）的规则断字。
- `'normalFast'`、`'fullFast'` 在 Android 11、12 上没有，写它们算写错。

### 写错时

写入这个系统上没有的名字：不抛异常，控制台输出一条警告，列出全部可用的名字，值不变。Android 13 起是：

```
[Nacre] hyphenationFrequency has no value "always"; expected one of: none / normal / full / normalFast / fullFast, ignored
```

Android 11、12 上的警告只列出前三个名字。

## 示例

```js
const body = new TextView();
body.text = 'Internationalization and localization are often abbreviated in software documentation.';
body.textLocales = ['en-US'];
body.breakStrategy = 'highQuality';
body.hyphenationFrequency = 'full';
console.log(body.hyphenationFrequency);
```

**结果**：控制台输出 `full`。放进页面后，行尾放不下的长词拆在两行，前一行末尾有连字符。

## 对应的 Android API

`TextView.setHyphenationFrequency(int)` 和 `getHyphenationFrequency()`。`Layout.HYPHENATION_FREQUENCY_NORMAL_FAST` 写成 `'normalFast'`，其余同理。

## 参见

- [`breakStrategy`](breakstrategy.md)：断字要配合的换行方式
- [`textLocales`](textlocales.md)：按哪种语言的规则断字
