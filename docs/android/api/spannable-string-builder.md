---
type: reference
native: android.text.SpannableStringBuilder
---

# `SpannableStringBuilder`

**`SpannableStringBuilder`** 表示可变的富文本缓冲区，按 UTF-16 字符下标区间挂载前景色、背景色、绝对字号、相对缩放、粗斜体、下划线、删除线、字体和可点击链接，通过 [`TextView.setSpannableText()`](text-view.md) 或赋值给 [`TextView.text`](text-view.md) 渲染。

**继承关系**：没有父类。

## 构造函数

```js
new SpannableStringBuilder(text?)
```

- 不传或传 `undefined`/`null` 创建空缓冲区。
- `text`：初始纯文本字符串。

## 实例属性

| 属性 | 说明 |
| --- | --- |
| `length` <small>只读</small> | 当前纯文本的 UTF-16 字符长度 |

## 实例方法

| 方法 | 说明 |
| --- | --- |
| `toString()` | 返回当前纯文本 |
| `append(text, spans?, flags?)` | 在末尾追加文字，并可选附带单个 span 或 span 数组；`flags` 默认 `'exclusiveExclusive'`；返回 `this` |
| `insert(where, text)` | 在 `where` 位置插入文字（越界抛 `RangeError`）；返回 `this` |
| `delete(start, end)` | 删除 `[start, end)` 区间文字（越界抛 `RangeError`）；返回 `this` |
| `replace(start, end, text)` | 用 `text` 替换 `[start, end)` 区间（越界抛 `RangeError`）；返回 `this` |
| `setSpan(span, start, end, flags?)` | 将 span 应用到 `[start, end)`（越界抛 `RangeError`）；`flags` 默认 `'exclusiveExclusive'`；返回 `this` |
| `removeSpan(span)` | 移除指定 span；返回 `this` |
| `clearSpans()` | 移除全部 span（保留纯文本）；返回 `this` |
| `clear()` | 清空全部纯文本和 span；返回 `this` |
| `getSpans(options?)` | 返回与 `{ start, end }`（默认全文）相交的冻结 span 数组 |
| `getSpanStart(span)` | 返回 span 起始下标，不在缓冲区内返回 `-1` |
| `getSpanEnd(span)` | 返回 span 结束下标，不在缓冲区内返回 `-1` |
| `getSpanFlags(span)` | 返回 span 边界标志（`SpanFlag`），不在缓冲区内返回 `null` |

`SpanFlag` 可选值：`'exclusiveExclusive'`（默认）、`'exclusiveInclusive'`、`'inclusiveExclusive'`、`'inclusiveInclusive'`。

## 示例

```js
const link = new ClickableSpan({ color: Color.BLUE, isUnderlineText: false });
link.addEventListener('click', () => console.log('clicked'));

const ssb = new SpannableStringBuilder('Hi ');
ssb.append('Bold', [new ForegroundColorSpan(Color.RED), new StyleSpan('bold')], 'exclusiveInclusive');
ssb.append(' Link', link);

const tv = new TextView(activity);
tv.setSpannableText(ssb);
```

## 对应的 Android API

`android.text.SpannableStringBuilder`。

## 参见

- [`TextView`](text-view.md)
- [`ForegroundColorSpan`](foreground-color-span.md)
- [`BackgroundColorSpan`](background-color-span.md)
- [`AbsoluteSizeSpan`](absolute-size-span.md)
- [`RelativeSizeSpan`](relative-size-span.md)
- [`StyleSpan`](style-span.md)
- [`UnderlineSpan`](underline-span.md)
- [`StrikethroughSpan`](strikethrough-span.md)
- [`TypefaceSpan`](typeface-span.md)
- [`ClickableSpan`](clickable-span.md)
