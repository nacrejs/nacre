---
type: reference
native: android.text.style.AbsoluteSizeSpan
---

# `AbsoluteSizeSpan`

**`AbsoluteSizeSpan`** 设定 [`SpannableStringBuilder`](spannable-string-builder.md) 中一段文字的绝对字号（单位 dp）。

**继承关系**：没有父类。

## 构造函数

`new AbsoluteSizeSpan(size, options?)`

- `size`：字号（dp），必须大于 `0`（否则抛 `RangeError`）。
- `options.fontScaling`：是否跟着系统字体大小缩放，默认 `true`（与 [`TextView.fontScaling`](text-view/fontscaling.md) 同步）。

## 实例属性

| 属性 | 说明 |
| --- | --- |
| `size` <small>只读</small> | 字号（dp） |
| `fontScaling` <small>只读</small> | 是否随系统字体缩放 |

## 对应的 Android API

`android.text.style.AbsoluteSizeSpan`。
