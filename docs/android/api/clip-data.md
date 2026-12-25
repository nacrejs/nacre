---
type: reference
native: android.content.ClipData
status: partial
---

# `ClipData`

**`ClipData`** 表示剪贴板上的一份内容：一段说明（[`ClipDescription`](clip-description.md)）加上一项或几项内容。每一项是一段文字、一段 HTML（带着它的纯文字）、或者一个网址。

`ClipData` 是一个值：建好之后不能改，对象和它的 `items` 都是冻结的。用 [`new ClipData()`](clip-data/constructor.md) 建一个，写进 [`application.clipboardManager.primaryClip`](clipboard-manager/primaryclip.md) 放上剪贴板；读 `primaryClip` 得到剪贴板上的那一份，每次读都是新的对象。

**继承关系**：没有父类。

## 构造函数

[`new ClipData()`](clip-data/constructor.md)：用标签和几项内容建一个 `ClipData`。MIME 类型按项算出来，不用自己写。

## 实例属性

全部只读，给它们赋值抛 `TypeError`。

| 属性 | 说明 |
| --- | --- |
| [`description`](clip-data/description.md) <small>只读</small> | 这份内容的说明：标签、MIME 类型、什么时候放上剪贴板的 |
| [`items`](clip-data/items.md) <small>只读</small> | 几项内容，每项是 `{ text, htmlText, uri }` |

## 示例

### 复制一段带格式的文字

从空白 App 开始，把一段加粗的文字放上剪贴板。能读 HTML 的 App 粘贴出来是粗体，别的 App 粘贴出来是纯文字。

```js
const clip = new ClipData({
  label: '公告',
  items: [{ text: '明天停服维护', htmlText: '<b>明天停服维护</b>' }],
});
console.log(clip.description.mimeTypes.join(', '));
application.clipboardManager.primaryClip = clip;
```

**效果**

- 控制台输出 `text/html`。
- 在别的 App 里粘贴，得到 `明天停服维护`：支持富文本的输入框里是粗体，别的是纯文字。

## 对应的 Android API

| Java | JS |
| --- | --- |
| `ClipData.newPlainText(label, text)` | `new ClipData({ label, items: [{ text }] })` |
| `ClipData.newHtmlText(label, text, html)` | `new ClipData({ label, items: [{ text, htmlText: html }] })` |
| `ClipData.newRawUri(label, uri)` | `new ClipData({ label, items: [{ uri }] })` |
| `new ClipData(description, item)` 再 `addItem(item)` | `new ClipData({ label, items: [...] })` |
| `clip.getDescription()` | `clip.description` |
| `clip.getItemCount()`、`clip.getItemAt(i)` | `clip.items.length`、`clip.items[i]` |
| `item.getText()`、`item.getHtmlText()`、`item.getUri()` | `item.text`、`item.htmlText`、`item.uri` |

## 参见

- [`ClipboardManager`](clipboard-manager.md)：把它放上剪贴板、从剪贴板读出来
- [`ClipDescription`](clip-description.md)：它的说明
- [`ContentResolver`](content-resolver.md)：读 `items` 里 `uri` 是 `content://` 地址的项
