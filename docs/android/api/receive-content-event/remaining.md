---
type: reference
native: "android.view.OnReceiveContentListener#onReceiveContent"
---

# `ReceiveContentEvent`：`remaining` 属性

**`remaining`** 属性是留给视图自己处理的那部分内容。[`receivecontent`](../view/receivecontent-event.md) 的监听器处理掉一部分或者全部内容，把剩下的写进来；监听器全部执行完，剩下的交给视图，比如输入框把文字插进去。

## 值

一个 [`ClipData`](../clip-data.md)，或者 `null`。

- 可读：是。
- 可写：是。这是 `ReceiveContentEvent` 唯一能写的属性。写 `undefined` 等于写 `null`。
- 一开始是 [`clip`](clip.md)，就是同一个对象：`e.remaining === e.clip` 是 `true`。

监听器全部执行完时，它是什么决定视图收到什么：

| 值 | 视图收到什么 |
| --- | --- |
| 还是 `clip`（没写，或者写回了 `e.clip`） | 全部内容 |
| `null` | 什么都不收：监听器把内容全部处理了 |
| 另一个 `ClipData` | 只收这一份 |

- 视图自己处理时，[`EditText`](../edit-text.md) 把文字插进去；普通的 [`View`](../view.md) 什么都不收。输入框插不进去的内容（比如图片）丢掉。
- 视图也没收下的部分，是 [`performReceiveContent()`](../view/performreceivecontent.md) 的返回值。
- 几个监听器都写了时，以最后写的为准。后执行的监听器读到的是前面的监听器写的值。
- 只在监听器执行的当场写才有用。监听器返回之后再写（比如在 `await` 之后），视图已经收过了，写了不起作用。要在后台读的内容（图片），先把 `remaining` 写好，再开始读。
- 用 [`new`](constructor.md) 创建的事件上也能写，写了只改这个值。

### 写错时

不是 `ClipData`、也不是 `null` 或 `undefined`：抛 `TypeError`，`Failed to set the 'remaining' property on 'ReceiveContentEvent': the value is not of type 'ClipData'.` 抛了之后值不变。

## 示例

### 全部自己处理

```js
const field = new EditText();
if ('receiveContentMimeTypes' in View.prototype) {
  field.receiveContentMimeTypes = ['text/*'];
  field.addEventListener('receivecontent', (e) => {
    console.log('收到了，但不插进去');
    e.remaining = null;
  });
}
```

**效果**：放进页面后，用户在输入框里粘贴，控制台输出 `收到了，但不插进去`，输入框的内容不变。

### 换成别的内容

```js
const field = new EditText();
if ('receiveContentMimeTypes' in View.prototype) {
  field.receiveContentMimeTypes = ['text/*'];
  field.addEventListener('receivecontent', (e) => {
    const text = e.clip.items.map((item) => item.text ?? '').join('').trim();
    e.remaining = new ClipData({ items: [{ text }] });
  });
}
```

**效果**：放进页面后，用户粘贴 `  A-1024  `，输入框里插进去的是去掉首尾空格的 `A-1024`。

## 对应的 Android API

`OnReceiveContentListener.onReceiveContent()` 的返回值：Java 返回 `payload` 是全部交给视图，返回 `null` 是全部处理了，返回 `ContentInfo.partition()` 分出来的另一份是只交一部分。这里写进 `remaining`。

## 参见

- [`ReceiveContentEvent`](../receive-content-event.md)
- [`receivecontent`](../view/receivecontent-event.md)
- [`ClipData`](../clip-data.md)：建一份要交给视图的内容
