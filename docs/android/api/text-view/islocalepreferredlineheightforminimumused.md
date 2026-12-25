---
type: reference
native: "android.widget.TextView#setLocalePreferredLineHeightForMinimumUsed"
---

# `TextView`：`isLocalePreferredLineHeightForMinimumUsed` 属性

**`isLocalePreferredLineHeightForMinimumUsed`** 属性表示每行是否至少留出文字的语言通常需要的行高。不同语言的文字通常需要的行高不一样，比如日文的字比拉丁字母高，日文的行也比英文的高。

> **注意**：从 Android 15 起才有这个属性。Android 11 到 14 上视图没有它，`'isLocalePreferredLineHeightForMinimumUsed' in label` 是 `false`，给它赋值不报错，也不起作用。用之前先判断。

## 值

布尔值。

- 可读：是。
- 可写：是。视图自由时也能写。
- 默认值：`TextView` 上是 `false`，[`EditText`](../edit-text.md) 上是 `true`。
- `true`：每行至少有文字的语言通常需要的高度。语言是 [`textLocales`](textlocales.md) 写的，没写时是系统的语言。比如语言是日文时，一行里只有英文，也留出日文的行高。这一行的字比这个高度还高时（比如缅甸文），按更高的算。
- `false`：每行的高度只按这一行实际用到的字算。
- [`minimumFontMetrics`](minimumfontmetrics.md) 不是 `null` 时，这一项不起作用，每行的下限按 `minimumFontMetrics`。

### 写错时

不报错。值按真假值转换：`1` 得到 `true`。

## 示例

```js
const greeting = new TextView();
greeting.text = 'Hello';
greeting.textLocales = ['ja-JP'];
if ('isLocalePreferredLineHeightForMinimumUsed' in greeting) {
  greeting.isLocalePreferredLineHeightForMinimumUsed = true;
  console.log(greeting.isLocalePreferredLineHeightForMinimumUsed);
}
```

**结果**：Android 15 起控制台输出 `true`，更老的系统上什么都不输出。放进页面后，这一行只有英文，行高和日文的行一样。

## 对应的 Android API

`TextView.setLocalePreferredLineHeightForMinimumUsed(boolean)` 和 `isLocalePreferredLineHeightForMinimumUsed()`（Android 15 起）。写 `true` 等于把 `Paint.getFontMetricsForLocale()` 取到的度量交给 `setMinimumFontMetrics()`。两个默认值是在 Pixel 6（Android 17）上实测的：不带系统主题的样式建出来的 `TextView` 是 `false`，`EditText` 是 `true`。

## 参见

- [`minimumFontMetrics`](minimumfontmetrics.md)：自己给每行的最小高度
- [`textLocales`](textlocales.md)：文字的语言
