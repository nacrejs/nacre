---
type: reference
native: "android.view.View#setOnReceiveContentListener"
---

# `View`：`receiveContentMimeTypes` 属性

**`receiveContentMimeTypes`** 属性是视图在自己会处理的内容之外，还要收哪些类型的内容：一组 MIME 类型，比如 `'image/*'`、`'image/gif'`。它不是空的时候，视图收到内容（用户粘贴、键盘发来图片、拖进来放下）先派发 [`receivecontent`](receivecontent-event.md) 事件，由监听器处理；输入框还会告诉键盘它收这些类型，键盘据此提供发图片、发 GIF 这类功能。

> **注意**：从 Android 12 起才有这个属性。Android 11 上视图没有它，用之前先判断 `'receiveContentMimeTypes' in View.prototype`。

## 值

一个冻结的字符串数组，每个是一个 MIME 类型。

- 可读：是。读到的是一份冻结的副本：和写进去的不是同一个数组，也改不了。
- 可写：是。视图自由时也能写，放进页面时交给系统。写进去的每一项先按字符串转换（`String()`）。
- 默认值：`[]`。
- 只有 JS 自己会改它，所以没有变化事件。

不是空数组时：

- 视图收到的内容先派发 [`receivecontent`](receivecontent-event.md)。监听器留在 [`remaining`](../receive-content-event/remaining.md) 里的部分，再交给视图自己处理。
- 派发给监听器的内容不只是这几种类型。比如写的是 `['image/*']`，用户粘贴文字也会派发，监听器要按内容的类型决定处理不处理。
- 在输入框上，键盘看到这几种类型，提供发送这些内容的功能，比如写了 `'image/*'`，键盘里的图片、GIF 可以直接发进来。具体提供什么由键盘决定。

是空数组时：不派发 `receivecontent`，内容全部由视图自己处理：输入框把文字插进去，普通的视图什么都不收。

类型的写法：

| 写法 | 意思 |
| --- | --- |
| `'image/gif'` | 一种类型 |
| `'image/*'` | 一大类，比如所有图片 |

不能以 `*` 开头：`'*/*'` 不接受。

### 写错时

- 不是数组：抛 `TypeError`，比如写 `'image/*'`：`receiveContentMimeTypes: expected an array of MIME types, got "image/*"`；写 `null`：`receiveContentMimeTypes: expected an array of MIME types, got null`。
- 里面有空字符串：抛 `TypeError`，`receiveContentMimeTypes: a MIME type cannot be an empty string`。
- 里面有以 `*` 开头的类型：不抛异常。控制台输出一条警告，这一次写入整个不生效：

```
[Nacre] receiveContentMimeTypes: "*/*" is not accepted (a type cannot start with '*'; give 'image/*' and the like), ignored
```

三种情况值都不变。

## 示例

### 让输入框收图片

```js
const field = new EditText();
if ('receiveContentMimeTypes' in View.prototype) {
  field.receiveContentMimeTypes = ['image/png', 'image/gif'];
  const types = field.receiveContentMimeTypes ?? [];
  console.log(types.join(', '), Object.isFrozen(types));
}
```

**结果**：Android 12 起控制台输出 `image/png, image/gif true`；Android 11 上什么都不输出。

### 写了 `'*/*'`

```js
const field = new EditText();
if ('receiveContentMimeTypes' in View.prototype) {
  field.receiveContentMimeTypes = ['image/*'];
  field.receiveContentMimeTypes = ['image/png', '*/*'];
  console.log((field.receiveContentMimeTypes ?? []).join(', '));
}
```

**结果**：控制台先输出上面那条警告，再输出 `image/*`：第二次写入整个不生效。

## 对应的 Android API

`View.setOnReceiveContentListener(mimeTypes, listener)`：Java 在一次调用里同时给类型和处理内容的监听器，这里类型是这个属性，监听器用 `addEventListener('receivecontent', …)` 加。Java 传 `null` 去掉监听器，这里写 `[]`。读回对应 `View.getReceiveContentMimeTypes()`。Java 对以 `*` 开头的类型抛 `IllegalArgumentException`，这里是警告。

## 参见

- [`receivecontent`](receivecontent-event.md)：收到内容时派发的事件
- [`performReceiveContent()`](performreceivecontent.md)：用代码交给视图一份内容
- [`ContentResolver`](../content-resolver.md)：读收到的图片
