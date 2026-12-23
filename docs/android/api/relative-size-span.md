---
type: reference
native: android.text.style.RelativeSizeSpan
---

# `RelativeSizeSpan`

**`RelativeSizeSpan`** 按当前字号的比例放大或缩小 [`SpannableStringBuilder`](spannable-string-builder.md) 中的一段文字。

**继承关系**：没有父类。

## 构造函数

`new RelativeSizeSpan(proportion)`

`proportion` 必须大于 `0`（比如 `0.8`、`1.5`），否则抛 `RangeError`。

## 实例属性

| 属性 | 说明 |
| --- | --- |
| `proportion` <small>只读</small> | 缩放比例 |

## 对应的 Android API

`android.text.style.RelativeSizeSpan`。
