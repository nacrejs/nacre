---
type: reference
native: "android.content.ClipDescription#isStyledText"
---

# `ClipDescription`：`isStyledText` 属性

**`isStyledText`** 只读属性表示这份内容的第一项是不是带样式的文字：放上剪贴板的那个 App 给文字加了粗体、颜色这类样式。

## 值

布尔值，或者 `null`。

- 可读：是。
- 可写：否。给它赋值抛 `TypeError`。
- `true`：第一项的文字带样式。`false`：不带。
- `null`：不知道。用 [`new ClipData()`](../clip-data/constructor.md) 建的、还没放上剪贴板的是 `null`；Android 11 上从剪贴板读到的也是 `null`。
- 从 Android 12 起，从剪贴板读到的是 `true` 或 `false`。这个 App 放上去的纯文字读回 `false`。

## 示例

```js
const d = application.clipboardManager.primaryClipDescription;
console.log(d?.isStyledText);
```

**结果**：Android 12 起，剪贴板上是纯文字时输出 `false`；剪贴板是空的时输出 `undefined`。Android 11 上剪贴板有内容时输出 `null`。

## 对应的 Android API

`ClipDescription.isStyledText()`，Android 12 起才有。

## 参见

- [`mimeTypes`](mimetypes.md)
