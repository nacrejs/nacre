---
type: reference
native: "android.view.OnReceiveContentListener#onReceiveContent"
---

# `View`：`receivecontent` 事件

**`receivecontent`** 事件在视图收到一份内容时派发：用户粘贴、键盘（输入法）发来一张图片、用户把内容拖进来放下，或者代码调了 [`performReceiveContent()`](performreceivecontent.md)。监听器可以处理掉其中的一部分或全部，剩下的交给视图自己处理。只在 [`receiveContentMimeTypes`](receivecontentmimetypes.md) 不是空的时候派发。

> **注意**：从 Android 12 起才有这个事件。Android 11 上视图没有 `receiveContentMimeTypes`，也就不会派发它。

## 语法

```
view.addEventListener('receivecontent', (event) => { })
```

## 事件对象

[`ReceiveContentEvent`](../receive-content-event.md)。`type` 是 `'receivecontent'`，`target` 是这个视图。另外带这几个字段：

| 字段 | 类型 | 含义 |
| --- | --- | --- |
| [`clip`](../receive-content-event/clip.md) | [`ClipData`](../clip-data.md) | 收到的内容。只读 |
| [`source`](../receive-content-event/source.md) | 字符串 | 内容从哪来，比如 `'clipboard'`、`'inputMethod'`。只读 |
| [`isPlainTextRequested`](../receive-content-event/isplaintextrequested.md) | 布尔值 | 用户是不是要求按纯文字粘贴。只读 |
| [`linkUri`](../receive-content-event/linkuri.md) | 字符串或 `null` | 内容附带的网页地址。只读 |
| [`remaining`](../receive-content-event/remaining.md) | `ClipData` 或 `null` | 留给视图自己处理的部分。可写，一开始是 `clip` |

不能取消：`cancelable` 是 `false`，`preventDefault()` 不起作用。不让视图处理某部分内容，就不把它留在 `remaining` 里：写 `null` 是全部自己处理了。

## 什么时候派发

- 视图收到内容的当场派发。监听器全部执行完，`remaining` 里剩下的交给视图自己处理：[`EditText`](../edit-text.md) 把文字插进去，普通的视图什么都不收。
- 用户在输入框里粘贴时派发，`source` 是 `'clipboard'`。
- 键盘发来图片、GIF 时派发，`source` 是 `'inputMethod'`；`clip` 里的项是 `content://` 地址，用 [`application.contentResolver`](../application/contentresolver.md) 读。
- 用户把内容拖到视图上放下时派发，`source` 是 `'dragAndDrop'`。
- 代码调 [`performReceiveContent()`](performreceivecontent.md) 时，在调用里派发。
- 派发的内容不只是 `receiveContentMimeTypes` 里的类型：写了 `['image/*']`，粘贴文字也派发。按内容的类型决定处理不处理，不处理的留在 `remaining` 里。
- 用户打字不派发它。打字的修改见 `EditText` 的 [`beforeinput`](../edit-text/beforeinput-event.md)。
- 视图自由时就能加监听器，放进页面、并且 `receiveContentMimeTypes` 不是空的时候开始收到。
- `remaining` 只在监听器执行的当场写才有用。读图片在后台进行，所以先决定哪些内容自己处理、写好 `remaining`，再开始读。
- 键盘发来图片时，读它的权限随内容一起给到这个 App；请在监听器里就调 `read()`，不要把地址存起来以后再读。

## 示例

### 输入框收键盘发来的图片

```js
const field = new EditText();
if ('receiveContentMimeTypes' in View.prototype) {
  field.receiveContentMimeTypes = ['image/*'];
  field.addEventListener('receivecontent', (e) => {
    const resolver = application.contentResolver;
    const rest = [];
    for (const item of e.clip.items) {
      const type = item.uri === null ? null : resolver.getType(item.uri);
      if (item.uri === null || type === null || !type.startsWith('image/')) {
        rest.push(item);
        continue;
      }
      resolver.read(item.uri)
        .then((blob) => console.log('收到图片', blob.type, blob.size))
        .catch((err) => console.log('读不出来', err.name));
    }
    if (rest.length === e.clip.items.length) return;
    e.remaining = rest.length === 0 ? null : new ClipData({ items: rest });
  });
}
```

**效果**

- 放进页面后，用户从键盘发一张 GIF：控制台输出 `收到图片 image/gif` 和字节数，输入框里不插任何东西。
- 用户粘贴文字：文字照常插进输入框。

### 看粘贴进来的是什么

```js
const field = new EditText();
if ('receiveContentMimeTypes' in View.prototype) {
  field.receiveContentMimeTypes = ['text/*'];
  field.addEventListener('receivecontent', (e) => {
    console.log(e.source, e.clip.items[0].text);
  });
}
```

**效果**：放进页面后，用户在输入框里粘贴 `pasted`，控制台输出 `clipboard pasted`，`pasted` 插进输入框。

## 对应的 Android API

`View.setOnReceiveContentListener(mimeTypes, listener)` 装的 `OnReceiveContentListener` 的 `onReceiveContent(view, payload)`。`payload` 是 `ContentInfo`，它的内容是事件的字段；Java 的返回值写成 `remaining`。Java 要在一次调用里同时给类型和监听器，这里类型是 [`receiveContentMimeTypes`](receivecontentmimetypes.md)，监听器用 `addEventListener()` 加。

## 参见

- [`ReceiveContentEvent`](../receive-content-event.md)：事件对象
- [`receiveContentMimeTypes`](receivecontentmimetypes.md)：收哪些类型
- [`performReceiveContent()`](performreceivecontent.md)：用代码交给视图一份内容
- [`ContentResolver`](../content-resolver.md)：读收到的图片
