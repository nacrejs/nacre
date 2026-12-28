---
type: reference
native: android.view.ContentInfo
---

# `ReceiveContentEvent`

**`ReceiveContentEvent`** 表示视图收到了一份内容：用户粘贴、键盘（输入法）发来一张图片、用户把内容拖进来放下，或者 App 的代码调了 [`performReceiveContent()`](view.md#实例方法)。

[`View`](view.md) 的 [`receivecontent`](view.md#事件) 事件是它。[`clip`](receive-content-event/clip.md) 是收到的内容，[`source`](receive-content-event/source.md) 说明内容从哪来。监听器处理掉其中的一部分或全部，把剩下的写进 [`remaining`](receive-content-event/remaining.md)；剩下的交给视图自己处理，比如输入框把文字插进去。

视图上的 [`receiveContentMimeTypes`](view.md#实例属性) 和 [`performReceiveContent()`](view.md#实例方法) 从 Android 12（API 31）起才提供，在 Android 11 上视图没有这两个成员；用之前先检查 `Build.VERSION.SDK_INT >= 31` 或 `'receiveContentMimeTypes' in View.prototype`。

**继承关系**：[`Event`](event.md) → `ReceiveContentEvent`

## 构造函数

[`ReceiveContentEvent()`](receive-content-event/constructor.md)

创建一个 `ReceiveContentEvent`。运行时派发 `receivecontent` 时自己创建它；App 的代码可以用它建一个事件对象，用 [`dispatchEvent()`](event-target/dispatchevent.md) 派发出去，试一试监听器。

## 实例属性

还继承 [`Event`](event.md) 的属性，最常用的是 `type` 和 `target`。

| 属性 | 说明 |
| --- | --- |
| [`clip`](receive-content-event/clip.md) <small>只读</small> | 收到的内容 |
| [`source`](receive-content-event/source.md) <small>只读</small> | 内容从哪来：粘贴、键盘、拖放…… |
| [`isPlainTextRequested`](receive-content-event/isplaintextrequested.md) <small>只读</small> | 用户是不是要求按纯文字粘贴 |
| [`linkUri`](receive-content-event/linkuri.md) <small>只读</small> | 内容附带的网页地址 |
| [`remaining`](receive-content-event/remaining.md) | 留给视图自己处理的部分：监听器把剩下的写进来 |

`remaining` 是唯一能写的属性。这些属性在原型上，不在事件对象自己身上：`Object.keys(event)` 和 `{ ...event }` 拿不到它们，要一个一个读。见[带字段的事件](event.md#带字段的事件)。

## 哪些事件是这个类

| 对象 | 事件 |
| --- | --- |
| [`View`](view.md) 和它的子类 | [`receivecontent`](view.md#事件) |

不能取消：`cancelable` 是 `false`，`preventDefault()` 不起作用。不让视图处理某部分内容，就不把它留在 `remaining` 里。

## 示例

输入框自己读收到的图片，别的内容照常交给输入框。

```js
application.addEventListener('activitycreate', (e) => {
  const field = new EditText(e.activity);
  if (Build.VERSION.SDK_INT >= 31) {
    field.receiveContentMimeTypes = ['image/*'];
    field.addEventListener('receivecontent', (ev) => {
      console.log(ev.source);
      const resolver = application.contentResolver;
      const rest = [];
      for (const item of ev.clip.items) {
        const type = item.uri === null ? null : resolver.getType(item.uri);
        if (item.uri === null || type === null || !type.startsWith('image/')) {
          rest.push(item);
          continue;
        }
        resolver.read(item.uri)
          .then((blob) => console.log('收到', blob.type, blob.size))
          .catch((err) => console.log('读不出来', err.name));
      }
      if (rest.length === ev.clip.items.length) return;
      ev.remaining = rest.length === 0 ? null : new ClipData({ items: rest });
    });
  }
  e.activity.setContentView(field);
});
```

**效果**

- 放进页面后，键盘发来一张 GIF：控制台输出 `inputMethod`，接着输出 `收到 image/gif` 和字节数；输入框里不插任何东西。
- 用户粘贴一段文字：控制台输出 `clipboard`，文字插进输入框。

## 对应的 Android API

`ContentInfo`：`OnReceiveContentListener.onReceiveContent(view, payload)` 的参数 `payload`。

| Java | JS |
| --- | --- |
| `payload.getClip()` | `event.clip` |
| `payload.getSource()`（整数） | `event.source`（字符串） |
| `(payload.getFlags() & ContentInfo.FLAG_CONVERT_TO_PLAIN_TEXT) != 0` | `event.isPlainTextRequested` |
| `payload.getLinkUri()` | `event.linkUri` |
| `onReceiveContent()` 的返回值 | 写进 `event.remaining` 的值 |

## 参见

- [`receivecontent`](view.md#事件)：什么时候派发
- [`receiveContentMimeTypes`](view.md#实例属性)：视图收哪些类型
- [`ContentResolver`](content-resolver.md)：读 `clip` 里的 `content://` 地址
- [`ClipData`](clip-data.md)：`clip` 和 `remaining` 的类型
