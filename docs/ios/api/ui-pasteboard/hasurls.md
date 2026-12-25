---
type: reference
native: UIPasteboard.hasURLs
---

# `UIPasteboard`：`hasURLs` 属性

**`hasURLs`** 属性表示剪贴板里有没有网址。它只查询，不取内容，不会弹出系统提示。

## 值

布尔。

- 只读。给它赋值抛 `TypeError`。
- `true`：至少有一条内容是网址。
- `false`：没有。
- 这个 App 自己改了内容时派发 [`change`](change-event.md) 事件。别的 App 改了内容时没有事件，回到前台后重新读。

## 示例

```js
const scratch = UIPasteboard.pasteboardWithUniqueName();
scratch.URL = 'https://example.com/';
console.log(scratch.hasURLs, scratch.hasStrings);
UIPasteboard.removePasteboardWithName(scratch.name);
```

**结果**：第一个值是 `true`。第二个值（只放了网址时算不算有文字）由系统决定。

## 对应的 iOS API

`UIPasteboard.hasURLs`。

## 参见

- [`URL`](url.md)
- [`detectPatternsForPatterns()`](detectpatternsforpatterns.md)：文字像不像网址
