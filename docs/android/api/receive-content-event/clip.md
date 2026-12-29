---
type: reference
native: "android.view.ContentInfo#getClip"
---

# `ReceiveContentEvent`：`clip` 属性

**`clip`** 只读属性是视图收到的内容：一个 [`ClipData`](../clip-data.md)。

## 值

一个 `ClipData`：一段说明（[`description`](../clip-data/description.md)）加上一项或几项内容（[`items`](../clip-data/items.md)），每项有 `text`、`htmlText`、`uri` 三个成员。

- 只读。给它赋值抛 `TypeError`。
- 同一个事件对象上每次读到同一个 `ClipData`。运行时派发事件时，[`remaining`](remaining.md) 一开始也是这个对象。
- 用户粘贴文字时，是剪贴板上的内容：粘贴 `pasted` 时，`clip.items[0].text` 是 `'pasted'`。
- 键盘发来图片、用户拖进来一个文件时，项的 `uri` 是一个 `content://` 地址，内容要用 [`application.contentResolver`](../application.md#实例属性) 读；`description.mimeTypes` 是内容的类型，比如 `['image/gif']`。
- [`performReceiveContent()`](../view.md#实例方法) 派发的：内容和传进去的一样，但不是同一个对象。
- 用 [`new`](constructor.md) 创建的：是给的那个 `ClipData`。

## 示例

```js
application.addEventListener('activitycreate', (e) => {
  const field = new EditText(e.activity);
  if (Build.VERSION.SDK_INT >= 31) {
    field.receiveContentMimeTypes = ['text/*'];
    field.addEventListener('receivecontent', (ev) => {
      for (const item of ev.clip.items) {
        console.log(item.text, item.uri);
      }
    });
  }
  e.activity.setContentView(field);
});
```

**效果**：放进页面后，用户在输入框里粘贴 `pasted`，控制台输出 `pasted null`，`pasted` 插进输入框。

## 对应的 Android API

`ContentInfo.getClip()`。Java 得到 `android.content.ClipData`，这里是冻结的 [`ClipData`](../clip-data.md) 值。

## 参见

- [`ClipData`](../clip-data.md)
- [`ContentResolver`](../content-resolver.md)：读 `uri` 是 `content://` 地址的项
- [`remaining`](remaining.md)：留给视图自己处理的部分
