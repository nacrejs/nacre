---
type: reference
native: android.text.style.StyleSpan
---

# `StyleSpan`

**`StyleSpan`** 给 [`SpannableStringBuilder`](spannable-string-builder.md) 中的一段文字加上粗体、斜体或常规字型。

**继承关系**：没有父类。

## 构造函数

```js
new StyleSpan(style)
```

- `style`：字型名称（`SpanStyle`）：`'normal'`、`'bold'`、`'italic'` 或 `'boldItalic'`；无效值抛 `TypeError`。

## 实例属性

| 属性 | 说明 |
| --- | --- |
| `style` <small>只读</small> | 样式名（`SpanStyle`） |

## 对应的 Android API

`android.text.style.StyleSpan`。

## 参见

- [`SpannableStringBuilder`](spannable-string-builder.md)
- [`TypefaceSpan`](typeface-span.md)
