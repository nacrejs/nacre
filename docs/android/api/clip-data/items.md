---
type: reference
native: "android.content.ClipData#getItemAt"
---

# `ClipData`：`items` 属性

**`items`** 只读属性是这份内容里的几项，按顺序。每一项是一段文字、一段 HTML（带着它的纯文字）或者一个网址。

## 值

一个冻结的数组，至少一项。每一项是一个冻结的对象，有三个成员：

| 成员 | 类型 | 意思 |
| --- | --- | --- |
| `text` | 字符串或 `null` | 一段文字。有 `htmlText` 时它是 HTML 的纯文字 |
| `htmlText` | 字符串或 `null` | 这段文字的 HTML 写法 |
| `uri` | 字符串或 `null` | 一个网址 |

- 可读：是。同一个 `ClipData` 每次读到同一个数组。
- 可写：否。给它赋值抛 `TypeError`；数组和每一项都不能改，往数组里加东西抛 `TypeError`。
- 用 [`new ClipData()`](constructor.md) 建的：是构造时给的那几项，没给的成员是 `null`。
- 从 [`primaryClip`](../clipboard-manager/primaryclip.md) 读到的：是剪贴板上的那几项。别的 App 复制的内容，三个成员可能都是 `null`（比如它放的是别的类型的数据）。

## 示例

### 粘贴剪贴板上的文字

```js
const clip = application.clipboardManager.primaryClip;
const text = clip === null ? '' : clip.items.map((item) => item.text ?? item.uri ?? '').join('\n');
console.log(text);
```

**结果**：控制台输出剪贴板上每一项的文字，没有文字的用网址，一项一行。

## 对应的 Android API

`ClipData.getItemCount()` 和 `getItemAt(index)`，每一项是 `ClipData.Item`：`item.getText()`、`getHtmlText()`、`getUri()` 写成 `item.text`、`item.htmlText`、`item.uri`。Java 的 `getText()` 得到 `CharSequence`，这里是字符串；`getUri()` 得到 `Uri`，这里是网址字符串。

## 参见

- [`description`](description.md)
- [`new ClipData()`](constructor.md)
