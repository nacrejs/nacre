---
type: reference
native: "android.widget.TextView#setTextLocales"
---

# `TextView`：`textLocales` 属性

**`textLocales`** 属性是这段文字的语言，按优先顺序排列，每种语言写成一个 BCP 47 语言标签。

语言标签是表示语言的标准写法：语言代码在前，后面用 `-` 接别的部分，比如文字（`'zh-Hant'`，繁体中文）、地区（`'ja-JP'`，日本的日文）。文字的语言决定这几件事：

- 几种语言共用的字用哪种字形。中文和日文里很多汉字的写法略有不同，比如「直」「骨」，同一个字按语言画成不同的样子。
- 断字的规则，见 [`hyphenationFrequency`](hyphenationfrequency.md)。
- 换行的规则：[`lineBreakStyle`](linebreakstyle.md) 和 [`lineBreakWordStyle`](linebreakwordstyle.md) 的 `'auto'` 按它选。
- [`isLocalePreferredLineHeightForMinimumUsed`](islocalepreferredlineheightforminimumused.md) 是 `true` 时，每行至少留出这种语言通常需要的行高。

## 值

字符串的数组，或者 `null`。

- 可读：是。读回的是写进去的标签，一份冻结的副本：之后改原来的数组不影响它。要改就整个重写。
- 可写：是。视图自由时也能写。
- 默认值：`null`，用系统设置里的语言。写回 `null` 也是。
- 数组里的每一项先用 `String()` 转成字符串。
- 只查标签的写法，不查这种语言存不存在。写法是：用 `-` 隔开的几段，第一段是 2 到 8 个字母，后面每段是 1 到 8 个字母或数字。`'zh_CN'`（下划线）是写错。

### 写错时

- 不是数组也不是 `null`，比如一个字符串：抛 `TypeError`，比如 `textLocales: expected an array of language tags or null, got "ja-JP"`。一种语言也要写成数组：`['ja-JP']`。
- 空数组：抛 `RangeError`：`textLocales: expected at least one language tag, or null`。不指定语言写 `null`。
- 有一项写法不对：不抛异常，控制台输出一条警告，整个数组都不生效，值不变：

```
[Nacre] textLocales: "ja_JP!" is not a well-formed language tag, ignored
```

抛了之后值不变。`undefined` 等于 `null`。

## 示例

```js
const word = new TextView();
word.text = '直骨';
word.textSize = 40;
word.textLocales = ['ja-JP'];
console.log(JSON.stringify(word.textLocales));
```

**结果**：控制台输出 `["ja-JP"]`。放进页面后，两个字按日文的字形画。

```js
const label = new TextView();
const tags = ['zh-Hant', 'en'];
label.textLocales = tags;
tags.push('ja');
console.log(JSON.stringify(label.textLocales), Object.isFrozen(label.textLocales));
```

**结果**：控制台输出 `["zh-Hant","en"] true`。写进去之后再改 `tags`，`textLocales` 不变。

## 对应的 Android API

`TextView.setTextLocales(LocaleList)` 和 `getTextLocales()`。`LocaleList.forLanguageTags("ja-JP,en")` 写成 `['ja-JP', 'en']`。Java 不收 `null` 和空的列表；这里的 `null` 表示用系统的语言，对应 Java 的 `LocaleList.getDefault()`；空数组抛 `RangeError`。

## 参见

- [`hyphenationFrequency`](hyphenationfrequency.md)：自动断字
- [`lineBreakStyle`](linebreakstyle.md)、[`lineBreakWordStyle`](linebreakwordstyle.md)：中文、日文、韩文的换行
- [`imeHintLocales`](../edit-text/imehintlocales.md)：希望键盘准备哪些语言
