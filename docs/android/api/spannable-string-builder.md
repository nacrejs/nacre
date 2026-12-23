---
type: reference
native: android.text.SpannableStringBuilder
status: partial
---

# `SpannableStringBuilder`

**`SpannableStringBuilder`** 是一个可变的富文本缓冲区：同一段文字里可以按 UTF-16 字符区间混排前景色、背景色、绝对字号、相对比例、粗斜体、下划线、删除线、字体和可点击链接，赋给 [`TextView.text`](text-view/text.md) 即可渲染。

`EditText` 只接收纯文本；将 `SpannableStringBuilder` 赋给 [`EditText.text`](edit-text.md) 会被转成 `toString()` 纯文本。

**继承关系**：没有父类。

## 构造函数

`new SpannableStringBuilder(text?)`

不传或传 `undefined` 建空缓冲区；传字符串时作为初始纯文本。

## 实例属性

| 属性 | 说明 |
| --- | --- |
| `length` <small>只读</small> | 当前纯文本的 UTF-16 字符数 |

## 实例方法

| 方法 | 说明 |
| --- | --- |
| `toString()` | 返回当前纯文本 |
| `append(text, spans?, flags?)` | 在末尾追加文字，并可选附带单个 span 或 span 数组；返回 `this` |
| `insert(where, text)` | 在 `where` 位置插入文字，按 span 标志自动调整区间；返回 `this` |
| `delete(start, end)` | 删除 `[start, end)` 区间文字并按 AOSP 规则调整或移除 span；返回 `this` |
| `replace(start, end, text)` | 用 `text` 替换 `[start, end)` 区间并按 AOSP 规则调整或移除 span；返回 `this` |
| `setSpan(span, start, end, flags?)` | 把 span 设为覆盖 `[start, end)`；同一 span 会移到新区间。默认 `'exclusiveExclusive'` |
| `removeSpan(span)` | 移除某个 span；返回 `this` |
| `clearSpans()` | 移除全部 span（保留文字）；返回 `this` |
| `clear()` | 清空全部文字和 span；返回 `this` |
| `getSpans(options?)` | 返回与 `{ start, end }`（默认全文）相交的冻结 span 数组 |
| `getSpanStart(span)` | 返回 span 起始偏移，不在缓冲区里返回 `-1` |
| `getSpanEnd(span)` | 返回 span 结束偏移，不在缓冲区里返回 `-1` |
| `getSpanFlags(span)` | 返回 span 边界标志（`SpanFlag`），不在缓冲区里返回 `null` |

`flags` 取值：`'exclusiveExclusive'`（默认）、`'exclusiveInclusive'`、`'inclusiveExclusive'`、`'inclusiveInclusive'`。当 `delete` 或非空 `replace` 使 span 坍缩到替换区间内时，遵循 `android.text.SpannableStringBuilder` 规则：仅 `'exclusiveExclusive'` span 会被自动移除，其余标志会按起止边界规则保留（或在整段非空 `replace` 时跟随新文本区间）。

## 示例

```js
const link = new ClickableSpan({ color: '#1976d2' });
link.addEventListener('click', () => console.log('打开协议'));

const text = new SpannableStringBuilder()
  .append('我已阅读并同意')
  .append('《用户协议》', [new StyleSpan('bold'), link]);

const tv = new TextView();
tv.text = text;
```

## 对应的 Android API

`android.text.SpannableStringBuilder`。

## 参见

- [`TextView`](text-view.md)
- [`ClickableSpan`](clickable-span.md)
