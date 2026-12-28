---
type: reference
native: "android.content.ClipboardManager#getPrimaryClipDescription"
---

# `ClipboardManager`：`primaryClipDescription` 属性

**`primaryClipDescription`** 只读属性说明系统剪贴板上现在的内容是什么：标签、MIME 类型、什么时候放上去的。它不取内容本身。

## 值

一个 [`ClipDescription`](../clip-description.md)，或者 `null`。

- 可读：是。剪贴板是空的时读到 `null`。每次读都向系统问一次，得到一个新的 `ClipDescription`。
- 可写：否。给它赋值抛 `TypeError`。
- 它不取剪贴板上的内容，所以读它时用户看不到「这个 App 读了剪贴板」的提示。
- 剪贴板上的内容变了时派发 [`primaryclipchange`](primaryclipchange-event.md)，再读一次得到新的说明。

要判断显不显示「粘贴」按钮，读它就够了：不是 `null`、[`mimeTypes`](../clip-description/mimetypes.md) 里有 `'text/plain'` 或 `'text/html'` 时，剪贴板上有文字。

## 示例

### 剪贴板上有文字时才显示「粘贴」

```js
application.addEventListener('activitycreate', (e) => {
  const cm = application.clipboardManager;
  const paste = new TextView(e.activity);
  paste.text = '粘贴';

  function update() {
    const d = cm.primaryClipDescription;
    const hasText = d !== null && (d.mimeTypes.includes('text/plain') || d.mimeTypes.includes('text/html'));
    paste.visibility = hasText ? 'visible' : 'gone';
  }

  update();
  cm.addEventListener('primaryclipchange', update);
  e.activity.setContentView(paste);
});
```

**效果**：剪贴板上有文字时「粘贴」显示出来，剪贴板清空后它不占位置。

## 对应的 Android API

`ClipboardManager.getPrimaryClipDescription()`。Java 的 `hasPrimaryClip()` 写成 `cm.primaryClipDescription !== null`。

## 参见

- [`ClipDescription`](../clip-description.md)
- [`primaryClip`](primaryclip.md)：取内容本身
