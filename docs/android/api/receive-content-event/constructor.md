---
type: reference
---

# `ReceiveContentEvent()` 构造函数

**`ReceiveContentEvent()`** 构造函数创建一个 [`ReceiveContentEvent`](../receive-content-event.md)。

## 语法

```
new ReceiveContentEvent(type, { clip })
new ReceiveContentEvent(type, { clip, source, isPlainTextRequested, linkUri, remaining, cancelable })
```

### 参数

**`type`**

事件名，按 `String()` 转成字符串。运行时派发的是 `'receivecontent'`。

**`options.clip`**

必填，对应 [`clip`](clip.md)。一个 [`ClipData`](../clip-data.md)，原样放进事件对象，不复制。

**`options.source`**

可选，对应 [`source`](source.md)。按 `String()` 转成字符串，必须是这六个名字之一：`'app'`、`'clipboard'`、`'inputMethod'`、`'dragAndDrop'`、`'autofill'`、`'processText'`。不传是 `'app'`。

**`options.isPlainTextRequested`**

可选，对应 [`isPlainTextRequested`](isplaintextrequested.md)。按真假值转换（`Boolean()`）。不给是 `false`。

**`options.linkUri`**

可选，对应 [`linkUri`](linkuri.md)。按 `String()` 转成字符串，`null` 保持 `null`。不给是 `null`。

**`options.remaining`**

可选，对应 [`remaining`](remaining.md)。一个 [`ClipData`](../clip-data.md) 或 `null`。不给时构造出的事件上为 `null`（运行时派发 `receivecontent` 时会把它设为 `clip`）。

**`options.cancelable`**

可选，布尔值，按真假值转换。不给是 `false`。

### 返回值

新建的 `ReceiveContentEvent`。

### 异常

**`TypeError`**

- 没传事件名：`Failed to construct 'ReceiveContentEvent': 1 argument required, but only 0 present.`
- `clip` 不是 `ClipData`（包括没传 `options` 或没传 `clip`）：比如 `ReceiveContentEvent: init.clip must be a ClipData, got undefined`。
- `source` 不是那六个名字之一：比如 `ReceiveContentEvent: init.source has invalid value "keyboard"`。
- 不带 `new`，当成函数调用。

## 说明

自己派发的事件只执行监听器：监听器写进 `remaining` 的值留在事件对象上，不交给视图，视图的内容不变。

## 示例

```js
const clip = new ClipData({ items: [{ text: 'hello' }] });
const event = new ReceiveContentEvent('receivecontent', {
  clip,
  source: 'clipboard',
  remaining: null,
});
console.log(event.clip === clip, event.source, event.remaining, event.isPlainTextRequested, event.linkUri);
```

**结果**：控制台输出 `true clipboard null false null`。

## 对应的 Android API

没有对应的 Java 构造。Java 用 `new ContentInfo.Builder(clip, source)` 建 `ContentInfo`，交给 [`performReceiveContent()`](../view.md#实例方法)；这里对应的是那个方法的 options。

## 参见

- [`ReceiveContentEvent`](../receive-content-event.md)
- [`dispatchEvent()`](../event-target/dispatchevent.md)：把自己建的事件派发出去
