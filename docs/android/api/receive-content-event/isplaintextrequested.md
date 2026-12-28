---
type: reference
native: "android.view.ContentInfo#getFlags"
---

# `ReceiveContentEvent`：`isPlainTextRequested` 属性

**`isPlainTextRequested`** 只读属性表示用户是不是要求按纯文字粘贴：去掉粗体、颜色、链接这些格式，只要文字。

## 值

布尔值。

- 只读。给它赋值抛 `TypeError`。
- `true`：用户在选中文字后的菜单里选了「以纯文本形式粘贴」这类操作。留在 [`remaining`](remaining.md) 里交给输入框的内容，输入框按纯文字插进去。
- `false`：普通的粘贴，以及别的来源的内容。
- [`performReceiveContent()`](../view.md#实例方法) 派发的：是传进去的 `isPlainTextRequested`，没传是 `false`。
- 用 [`new`](constructor.md) 创建时没给，是 `false`。

## 示例

```js
application.addEventListener('activitycreate', (e) => {
  const field = new EditText(e.activity);
  if (Build.VERSION.SDK_INT >= 31) {
    field.receiveContentMimeTypes = ['text/*'];
    field.addEventListener('receivecontent', (ev) => {
      console.log(ev.source, ev.isPlainTextRequested);
    });
  }
  e.activity.setContentView(field);
});
```

**效果**：放进页面后，用户在输入框里普通地粘贴，控制台输出 `clipboard false`。

## 对应的 Android API

`ContentInfo.getFlags()` 里的 `ContentInfo.FLAG_CONVERT_TO_PLAIN_TEXT` 这一位：有这一位是 `true`。

## 参见

- [`ReceiveContentEvent`](../receive-content-event.md)
- [`performReceiveContent()`](../view.md#实例方法)：自己交内容时给 `isPlainTextRequested`
