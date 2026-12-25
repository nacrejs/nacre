---
type: reference
native: "android.webkit.WebView#setWebContentsDebuggingEnabled"
---

# `WebView.webContentsDebuggingEnabled` 静态属性

**`WebView.webContentsDebuggingEnabled`** 静态属性决定 App 里的网页能不能在电脑上用 Chrome 的开发者工具检查：手机用线连着电脑时，在电脑的 Chrome 里打开 `chrome://inspect`，可以查看和修改网页的元素、看它的控制台和网络请求。

## 值

布尔值。

- 可读：是。
- 可写：是。写进去的值原样读回。
- 默认值：`false`。
- 整个 App 一个开关，管 App 里所有的网页，不分是哪个 `WebView`。不需要先建 `WebView` 就能读写。
- 是 `true` 时，App 里的网页能在 `chrome://inspect` 里看到并检查；是 `false` 时不能。
- 只有 JS 自己会改它，所以没有变化事件。

### 写错时

没有写错的情况：写进去的值按 `Boolean()` 转换。写 `1` 得到 `true`，写 `0`、`''`、`null` 得到 `false`。

## 示例

```js
WebView.webContentsDebuggingEnabled = true;
console.log(WebView.webContentsDebuggingEnabled);
```

**效果**

- 控制台输出 `true`。
- 手机连着电脑时，电脑的 Chrome 打开 `chrome://inspect`，列表里有 App 里的网页，点「inspect」打开开发者工具。

> **注意**：打开之后，用线连着这台手机的电脑可以查看和修改 App 里网页的内容和数据。发给用户的 App 里不要打开它。

## 对应的 Android API

`WebView.setWebContentsDebuggingEnabled(boolean)`。Java 只有设的方法，没有读的方法；这里是一个可读写的静态属性，读出的是 JS 上一次写进去的值。

## 参见

- [`WebView`](../web-view.md)
- [`console-message`](../web-contents/console-message-event.md)：不连电脑，在 App 里读网页的控制台输出
