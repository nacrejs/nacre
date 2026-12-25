---
type: reference
native: "android.widget.TextView#setImeHintLocales"
---

# `EditText`：`imeHintLocales` 属性

**`imeHintLocales`** 属性是希望键盘为这个输入框准备的语言，按优先顺序排列，每种语言写成一个 BCP 47 语言标签（`'fr-FR'`、`'ja'`）。

它是给输入法的提示。输入法是系统里负责打字的程序，可以照着它切换键盘的语言，也可以不理。

## 值

字符串的数组，或者 `null`。

- 可读：是。读回的是写进去的标签，一份冻结的副本：之后改原来的数组不影响它。要改就整个重写。
- 可写：是。视图自由时也能写。
- 默认值：`null`，不提示，由输入法自己决定。写回 `null` 也是。
- 输入框有焦点时写它，输入框重新开始一次输入，键盘马上拿到新的语言，不用等下次拿到焦点。
- 数组里的每一项先用 `String()` 转成字符串。只查标签的写法，不查这种语言存不存在，写法和 [`textLocales`](../text-view/textlocales.md) 一样：用 `-` 隔开的几段，第一段是 2 到 8 个字母，后面每段是 1 到 8 个字母或数字。
- 只有 `EditText` 有这个属性，`TextView` 上没有。
- 键盘照不照做，由用户装的输入法决定。

### 写错时

- 不是数组也不是 `null`，比如一个字符串：抛 `TypeError`，比如 `imeHintLocales: expected an array of language tags or null, got "fr-FR"`。一种语言也要写成数组：`['fr-FR']`。
- 空数组：抛 `RangeError`：`imeHintLocales: expected at least one language tag, or null`。不提示写 `null`。
- 有一项写法不对：不抛异常，控制台输出一条警告，整个数组都不生效，值不变：

```
[Nacre] imeHintLocales: "--" is not a well-formed language tag, ignored
```

抛了之后值不变。`undefined` 等于 `null`。

## 示例

```js
const address = new EditText();
address.hint = 'Adresse de livraison';
address.imeHintLocales = ['fr-FR'];
console.log(JSON.stringify(address.imeHintLocales));
```

**结果**：控制台输出 `["fr-FR"]`。用户点这个输入框时，装了法语的键盘切到法语。

## 对应的 Android API

`TextView.setImeHintLocales(LocaleList)` 和 `getImeHintLocales()`。`LocaleList.forLanguageTags("fr-FR")` 写成 `['fr-FR']`。Java 里输入框有焦点时，要再调 `InputMethodManager.restartInput()` 新的值才马上生效；这里写了就生效。

## 参见

- [`textLocales`](../text-view/textlocales.md)：文字本身的语言
- [`inputType`](inputtype.md)：输入的种类
- [做一个输入框](../../guides/text-input.md)
