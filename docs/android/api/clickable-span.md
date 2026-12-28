---
type: reference
native: android.text.style.ClickableSpan
---

# `ClickableSpan`

**`ClickableSpan`** 让 [`SpannableStringBuilder`](spannable-string-builder.md) 中覆盖的一段文字成为可点击链接；当带有该 span 的 `SpannableStringBuilder` 设置给 [`TextView`](text-view.md) 并被点击时，会在 `ClickableSpan` 实例上派发 `click` 事件。

**继承关系**：[`EventTarget`](event-target.md) → `ClickableSpan`

## 构造函数

```js
new ClickableSpan(options?)
```

- `options.color`：32 位 ARGB 整数颜色或 `null`（默认 `null`，跟随系统链接颜色）。
- `options.isUnderlineText`：是否绘制下划线，默认 `true`。

## 实例属性

| 属性 | 说明 |
| --- | --- |
| `color` <small>只读</small> | 32 位 ARGB 整数颜色或 `null` |
| `isUnderlineText` <small>只读</small> | 是否绘制下划线 |

## 实例方法

还继承 [`EventTarget`](event-target.md) 的方法。

| 方法 | 说明 |
| --- | --- |
| `addEventListener(type, callback, options?)` | 注册 `'click'` 监听器（支持 `{ once }`） |
| `removeEventListener(type, callback)` | 移除 `'click'` 监听器 |

## 事件

| 事件 | 事件类 | 什么时候派发 |
| --- | --- | --- |
| `click` | [`Event`](event.md) | 用户点击该链接文字区间时 |

## 示例

```js
const clickSpan = new ClickableSpan({ color: Color.BLUE, isUnderlineText: false });
clickSpan.addEventListener('click', () => {
  console.log('link clicked');
});
```

## 对应的 Android API

`android.text.style.ClickableSpan` 配合 `android.text.method.LinkMovementMethod`。

## 参见

- [`SpannableStringBuilder`](spannable-string-builder.md)
- [`TextView`](text-view.md)
- [`Color`](color.md)
