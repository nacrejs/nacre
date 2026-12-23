---
type: reference
native: android.text.style.BackgroundColorSpan
---

# `BackgroundColorSpan`

**`BackgroundColorSpan`** 修改 [`SpannableStringBuilder`](spannable-string-builder.md) 中一段文字的背景高亮色。

**继承关系**：没有父类。

## 构造函数

`new BackgroundColorSpan(color)`

`color` 必须是合法的 CSS 颜色字符串；无效颜色抛 `TypeError`。

## 实例属性

| 属性 | 说明 |
| --- | --- |
| `color` <small>只读</small> | 构造时传入的颜色字符串 |

## 对应的 Android API

`android.text.style.BackgroundColorSpan`。
