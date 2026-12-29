---
type: reference
native: android.text.style.AbsoluteSizeSpan
---

# `AbsoluteSizeSpan`

**`AbsoluteSizeSpan`** 设定 [`SpannableStringBuilder`](spannable-string-builder.md) 中一段文字的绝对字号。

**继承关系**：没有父类。

## 构造函数

```js
new AbsoluteSizeSpan(size, dip?)
```

- `size`：整数绝对字号，必须大于 `0`（否则抛 `RangeError`）。
- `dip`：布尔值，可选，默认 `false`。为 `false` 时 `size` 单位为像素（px）；为 `true` 时单位为设备无关像素（dp）。

## 实例属性

| 属性 | 说明 |
| --- | --- |
| `size` <small>只读</small> | 绝对字号整数 |
| `dip` <small>只读</small> | `size` 是否按 dp 解释（`false` 表示 px） |

## 对应的 Android API

`android.text.style.AbsoluteSizeSpan`。

## 参见

- [`SpannableStringBuilder`](spannable-string-builder.md)
- [`RelativeSizeSpan`](relative-size-span.md)
