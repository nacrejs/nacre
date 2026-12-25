---
type: reference
native: "androidx.webkit.JavaScriptReplyProxy#postMessage"
---

# `WebContents`：`send()` 方法

**`send()`** 方法给网页的预加载脚本发一条消息。预加载脚本用 `ipcRenderer.on(channel, listener)` 收。

## 语法

```
send(channel, ...args)
```

### 参数

**`channel`**

频道名，字符串，按 `String()` 转换。网页那边按频道名分发给监听器。

**`...args`**

任意个参数，原样交给网页那边的监听器，排在事件对象后面。只能是 `null`、字符串、有限的数、布尔、数组和这些值组成的普通对象。`undefined` 当成 `null`。

### 返回值

无（`undefined`）。

消息发出去就返回，不等网页收到。下面几种情况消息没人收，直接丢掉，不报错：

- 网页那边没有用 `ipcRenderer.on()` 监听这个频道。
- `WebView` 没配[预加载脚本](../web-view.md#预加载脚本)。
- 网页还没开始加载，预加载脚本还没执行。

### 异常

**`DOMException`**

- `name` 是 `DataCloneError`：参数带不过去。报错里写明是第几个参数、哪个位置，比如 `send: argument 1: function cannot be sent; only null, strings, finite numbers, booleans, arrays and plain objects of those`、`send: argument 2: only plain objects can be sent, got Date`。日期、`Map`、`NaN`、`Infinity`、函数、Symbol、成环的对象都是这样。
- `name` 是 `InvalidStateError`：`WebView` 还没放进页面（`Failed to execute 'send': the view is not attached to an activity`），网页已经销毁，或者网页的进程没了。

## 说明

`send()` 只能发给预加载脚本。网页自己的脚本收不到，除非预加载脚本用 `contextBridge.exposeInMainWorld()` 转给它。

网页里的任何脚本都能冒充 App 往通道里塞消息，预加载脚本收到的消息不能当作一定来自 App。

## 示例

App 这边：

```js
/** @param {WebContents} contents */
function setTheme(contents) {
  contents.addEventListener('did-finish-load', () => {
    contents.send('theme', 'dark', { fontScale: 1.2 });
  });
}
```

预加载脚本里（项目的 `assets/web/preload.js`）：

```javascript
ipcRenderer.on('theme', (event, name, options) => {
  document.documentElement.dataset.theme = name;
  document.documentElement.style.fontSize = options.fontScale * 100 + '%';
});
```

**效果**：每次加载完，网页的 `<html>` 上有 `data-theme="dark"`，字号放大到 120%。

日期这类值先自己转好：

```js
/** @param {WebContents} contents */
function sendTime(contents) {
  contents.send('now', Date.now());
}
```

**效果**：网页那边收到一个毫秒数，用 `new Date(ms)` 转回日期。

## 对应的 Android API

AndroidX `webkit` 的 `JavaScriptReplyProxy.postMessage(String)`。JS 里不用自己编 JSON，参数在发之前检查。写法照 Electron 的 `contents.send(channel, ...args)`。

## 参见

- [`ipc-message`](ipc-message-event.md)：反方向，网页发给 App
- [`ipc`](ipc.md)：网页向 App 要一个结果
- [App 主动通知网页](../../guides/web-page-messaging.md#app-主动通知网页)
