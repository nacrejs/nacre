---
type: reference
native: "android.widget.TextView#setText"
---

# `TextView`：`text` 属性

**`text`** 属性是 `TextView` 显示的文字。

## 值

字符串或 [`SpannableStringBuilder`](../spannable-string-builder.md)。

- 可读：是。写进去的字符串或 `SpannableStringBuilder` 原样读回。
- 可写：是。视图自由时也能写。
- 默认值：`''`（空字符串）。
- 文字里的 `\n` 是换行。宽度放不下时，文字在单词或字之间自动换行，除非 `maxLines` 限制了行数。
- 写进去的字符串原样读回，包括表情符号这类不在基本平面里的字。
- 传入含 [`ClickableSpan`](../clickable-span.md) 的 `SpannableStringBuilder` 时，视图会自动启用链接点击路由并在点击时派发该 span 的 `click` 事件。

### 写错时

不报错。非 `SpannableStringBuilder` 的值按 `String()` 转成字符串：`label.text = 5` 读回 `'5'`。`null` 和 `undefined` 得到空字符串。

## 示例

```js
const label = new TextView();
label.text = '第一行\n第二行';
console.log(label.text.split('\n').length);
```

**结果**：控制台输出 `2`。放进页面后显示成两行。

```js
const counter = new TextView();
let taps = 0;
counter.text = '点我';
counter.addEventListener('click', () => {
  taps++;
  counter.text = '点了 ' + taps + ' 次';
});
```

**效果**：放进页面后显示「点我」，每点一下文字变成「点了 1 次」「点了 2 次」……

## 对应的 Android API

`TextView.setText(CharSequence)` 和 `getText()`。

## 参见

- [`maxLines`](maxlines.md)、[`ellipsize`](ellipsize.md)：限制行数、放不下时加省略号
- [显示文字](../../guides/text.md)
