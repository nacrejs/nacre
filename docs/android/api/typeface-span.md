---
type: reference
native: android.text.style.TypefaceSpan
---

# `TypefaceSpan`

**`TypefaceSpan`** 给 [`SpannableStringBuilder`](spannable-string-builder.md) 中的一段文字指定自定义 [`Typeface`](typeface.md)。

**继承关系**：没有父类。

## 构造函数

```js
new TypefaceSpan(typeface)
```

- `typeface`：[`Typeface`](typeface.md) 实例；传其他值抛 `TypeError`。

## 实例属性

| 属性 | 说明 |
| --- | --- |
| `typeface` <small>只读</small> | [`Typeface`](typeface.md) 实例或 `null` |

## 对应的 Android API

`android.text.style.TypefaceSpan(Typeface)`。

## 参见

- [`SpannableStringBuilder`](spannable-string-builder.md)
- [`Typeface`](typeface.md)
