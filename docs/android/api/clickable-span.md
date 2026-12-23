---
type: reference
native: android.text.style.ClickableSpan
---

# `ClickableSpan`

**`ClickableSpan`** 让 [`SpannableStringBuilder`](spannable-string-builder.md) 中覆盖的一段文字成为可点击链接；当用户点击这段文字时，运行时会在该 `ClickableSpan` 实例上派发 [`click`](view/click-event.md) 事件。

**继承关系**：[`EventTarget`](event-target.md) → `ClickableSpan`

## 构造函数

`new ClickableSpan(options?)`

- `options.color`：CSS 颜色字符串，或 `null`（默认 `null`，跟随系统链接颜色）；传错颜色抛 `TypeError`。
- `options.isUnderlineText`：是否带下划线，默认 `true`。

## 实例属性

| 属性 | 说明 |
| --- | --- |
| `color` <small>只读</small> | CSS 颜色字符串或 `null` |
| `isUnderlineText` <small>只读</small> | 是否画下划线 |

## 事件

| 事件 | 说明 |
| --- | --- |
| `click` | 用户在附着到页面的 `TextView` 里点了这一段链接文字时派发 |

## 对应的 Android API

`android.text.style.ClickableSpan` 配合 `LinkMovementMethod`。
