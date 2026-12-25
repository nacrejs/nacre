---
type: reference
native: "android.content.ClipDescription#getMimeType"
---

# `ClipDescription`：`mimeTypes` 属性

**`mimeTypes`** 只读属性是这份内容里有哪些格式的数据，写成 MIME 类型。MIME 类型是标明数据格式的字符串，比如 `'text/plain'`。

## 值

一个冻结的字符串数组，按第一次出现的顺序，不重复。

- 可读：是。同一个 `ClipDescription` 每次读到同一个数组。
- 可写：否。给它赋值抛 `TypeError`，数组不能改。
- 用 [`new ClipData()`](../clip-data/constructor.md) 建的，按项算出来，只有这三种：

| MIME 类型 | 什么样的项 |
| --- | --- |
| `'text/plain'` | 只有 `text` 的项 |
| `'text/html'` | 有 `htmlText` 的项 |
| `'text/uri-list'` | 有 `uri` 的项 |

- 从剪贴板读到的：是放上剪贴板的那个 App 写的。别的 App 放的可能有别的类型，比如 `'image/png'`。

## 示例

### 判断剪贴板上有没有文字

```js
const d = application.clipboardManager.primaryClipDescription;
const hasText = d !== null && d.mimeTypes.some((t) => t === 'text/plain' || t === 'text/html');
console.log(hasText);
```

**结果**：剪贴板上有文字时输出 `true`。

## 对应的 Android API

`ClipDescription.getMimeTypeCount()` 和 `getMimeType(index)`。Java 的 `hasMimeType(type)` 写成 `mimeTypes.includes(type)`。

## 参见

- [`items`](../clip-data/items.md)：MIME 类型是按它算的
