---
type: reference
native: "android.view.View#performReceiveContent"
---

# `View`：`performReceiveContent()` 方法

**`performReceiveContent()`** 方法用代码交给视图一份内容，和用户粘贴进来一样：[`receiveContentMimeTypes`](receivecontentmimetypes.md) 不是空的时候先派发 [`receivecontent`](receivecontent-event.md) 事件，再由视图自己处理监听器留下的部分。App 自己做的「粘贴」按钮用它。

> **注意**：从 Android 12 起才有这个方法。Android 11 上视图没有它，用之前先判断 `'performReceiveContent' in View.prototype`，或者 `view.performReceiveContent !== undefined`。

## 语法

```
performReceiveContent({ clip })
performReceiveContent({ clip, source, isPlainTextRequested, linkUri })
```

### 参数

**`options.clip`**

必填，要交给视图的内容，一个 [`ClipData`](../clip-data.md)。

**`options.source`**

可选，内容从哪来，派发的事件的 [`source`](../receive-content-event/source.md)。按 `String()` 转成字符串，必须是那六个名字之一：`'app'`、`'clipboard'`、`'inputMethod'`、`'dragAndDrop'`、`'autofill'`、`'processText'`。不给是 `'app'`。

**`options.isPlainTextRequested`**

可选，要不要按纯文字处理，派发的事件的 [`isPlainTextRequested`](../receive-content-event/isplaintextrequested.md)。按真假值转换（`Boolean()`）。不给是 `false`。

**`options.linkUri`**

可选，内容附带的网页地址，派发的事件的 [`linkUri`](../receive-content-event/linkuri.md)。按 `String()` 转成字符串，`null` 和 `undefined` 得到 `null`。不给是 `null`。

### 返回值

一个 [`ClipData`](../clip-data.md)，或者 `null`：监听器和视图都没收下的那部分内容。

- `null`：内容全部被收下了。比如输入框把文字全插了进去，或者监听器把 [`remaining`](../receive-content-event/remaining.md) 写成了 `null`。
- 一个 `ClipData`：剩下的部分。它是新的对象，不是传进去的那个。普通的 [`View`](../view.md) 自己什么都不收，没有监听器处理时，返回的是和传进去一样的内容。

### 异常

**`TypeError`**

- 没传参数：`Failed to execute 'performReceiveContent' on 'View': 1 argument required, but only 0 present.`
- 参数不是对象，比如传了一个数：`Failed to execute 'performReceiveContent' on 'View': parameter 1 is not of type 'object'.`
- 没给 `clip`，或者参数是 `null`、`undefined`：`Failed to execute 'performReceiveContent' on 'View': required member clip is undefined.`
- `clip` 不是 `ClipData`，比如传了一个普通对象：`Failed to execute 'performReceiveContent' on 'View': clip is not of type 'ClipData'.`
- `source` 不是那六个名字之一：比如 `Failed to execute 'performReceiveContent' on 'View': source has no value "keyboard"; expected one of: app / clipboard / inputMethod / dragAndDrop / autofill / processText`。

**`DOMException`**

视图自由时调用，抛 `InvalidStateError`：`Failed to execute 'performReceiveContent': the view is not attached to an activity`。参数写错时先抛上面的 `TypeError`。

## 说明

- 全部在调用的当场做完：`receivecontent` 在调用里派发，监听器执行完，视图处理完，才返回。返回时输入框的内容已经是新的。
- `receiveContentMimeTypes` 是空的时候不派发事件，内容直接交给视图自己处理。
- 视图自己处理时，[`EditText`](../edit-text.md) 把文字插进去；普通的 `View` 什么都不收，原样剩下。

## 示例

### 做一个「粘贴」按钮

```js
application.addEventListener('activitycreate', (e) => {
  const root = new LinearLayout();
  root.orientation = 'vertical';
  const field = new EditText();
  const paste = new TextView();
  paste.text = '粘贴';
  paste.isClickable = true;
  paste.addEventListener('click', () => {
    const clip = application.clipboardManager.primaryClip;
    if (clip === null || field.performReceiveContent === undefined) return;
    field.performReceiveContent({ clip });
  });
  root.addView(field);
  root.addView(paste);
  e.activity.contentView = root;
});
```

**效果**：用户点「粘贴」，剪贴板上的文字插进输入框。

### 普通视图不收内容

```js
application.addEventListener('activitycreate', (e) => {
  const box = new View();
  e.activity.contentView = box;
  if (box.performReceiveContent === undefined) return;
  const left = box.performReceiveContent({ clip: new ClipData({ items: [{ text: 'hello' }] }) });
  console.log(left === null ? 'null' : left.items[0].text);
});
```

**结果**：Android 12 起控制台输出 `hello`：普通视图不收内容，原样剩下。

### 自由的视图

```js
const field = new EditText();
try {
  if (field.performReceiveContent !== undefined) {
    field.performReceiveContent({ clip: new ClipData({ items: [{ text: 'hi' }] }) });
  }
} catch (err) {
  if (err instanceof DOMException) console.log(err.name);
}
```

**结果**：Android 12 起控制台输出 `InvalidStateError`。

## 对应的 Android API

`View.performReceiveContent(ContentInfo)`。Java 先用 `new ContentInfo.Builder(clip, source)` 建一个 `ContentInfo`，`setFlags(ContentInfo.FLAG_CONVERT_TO_PLAIN_TEXT)` 对应 `isPlainTextRequested: true`，`setLinkUri(uri)` 对应 `linkUri`；这里写成 options。Java 返回剩下的 `ContentInfo` 或 `null`，这里返回 `ClipData` 或 `null`。

## 参见

- [`receivecontent`](receivecontent-event.md)：它先派发的事件
- [`receiveContentMimeTypes`](receivecontentmimetypes.md)：不是空的时候才派发事件
- [`ClipboardManager`](../clipboard-manager.md)：读剪贴板上的内容
