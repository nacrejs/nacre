---
type: reference
native: "android.content.ClipboardManager#addPrimaryClipChangedListener"
---

# `ClipboardManager`：`primaryclipchange` 事件

**`primaryclipchange`** 事件在系统剪贴板上的内容变了时派发：这个 App 或者别的 App 放上了新内容，或者剪贴板被清空。

## 语法

```
application.clipboardManager.addEventListener('primaryclipchange', (event) => { })
```

## 事件对象

[`Event`](../event.md)。`target` 是 `application.clipboardManager`，不能取消，不带别的数据。新的内容读 [`primaryClip`](primaryclip.md) 或 [`primaryClipDescription`](primaryclipdescription.md)。

## 什么时候派发

- 这个 App 写了 [`primaryClip`](primaryclip.md)：写一个 `ClipData`，或者写 `null` 清空。
- 别的 App 往剪贴板上放了内容。
- 在稍后派发，不在剪贴板变的那一刻：写完 `primaryClip` 的那一行之后，同步的代码先跑完，事件才来。
- 写 `primaryClip` 时抛了 `TypeError` 的，剪贴板没变，不派发。
- `removeEventListener` 之后不再收到。

## 示例

```js
const cm = application.clipboardManager;
cm.addEventListener('primaryclipchange', () => {
  const d = cm.primaryClipDescription;
  console.log(d === null ? '剪贴板空了' : '剪贴板上是 ' + d.mimeTypes.join(', '));
});
cm.primaryClip = new ClipData({ items: [{ text: '你好' }] });
```

**效果**：控制台输出 `剪贴板上是 text/plain`。

## 对应的 Android API

`ClipboardManager.addPrimaryClipChangedListener()`。JS 里第一次加这个事件的监听器时才向系统注册。

## 参见

- [`primaryClip`](primaryclip.md)
- [`primaryClipDescription`](primaryclipdescription.md)
