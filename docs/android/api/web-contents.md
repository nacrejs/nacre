---
type: reference
native: android.webkit.WebView
status: partial
---

# `WebContents`

**`WebContents`** 表示 [`WebView`](web-view.md) 里的那张网页。加载地址、后退前进、监听加载过程、在网页里执行脚本、和网页互发消息、在网页里查找文字，都在它上面。

`WebView` 管视图本身，`WebContents` 管网页：

| 想做的事 | 用哪个 | 例子 |
| --- | --- | --- |
| 改位置和大小 | `WebView` | `web.layout = { width: 'matchParent', height: 400 }` |
| 显示、隐藏、透明度 | `WebView` | `web.visibility = 'gone'` |
| 加载地址、后退前进 | `WebContents` | `web.webContents.loadURL(…)` |
| 监听加载过程 | `WebContents` | `web.webContents.addEventListener(…)` |

网页只在 `WebView` 放进页面之后才有：视图自由时，加载、执行脚本这类动作当场抛 `InvalidStateError`，读的那几个方法给「还没加载」的值。见[没放进页面时](#没放进页面时)。

**继承关系**：[`EventTarget`](event-target.md) → `WebContents`

怎么用它显示网页、处理加载失败、限制跳转，见指南[显示网页](../guides/web-pages.md)；和网页互发消息见[让网页和 App 互发消息](../guides/web-page-messaging.md)。

## 构造函数

不能用 `new` 创建：`new WebContents()` 抛 `TypeError: Illegal constructor: WebContents is created by the system, not by new`。它随 `WebView` 一起创建，从 [`webView.webContents`](web-view/webcontents.md) 得到。

## 实例属性

| 属性 | 说明 |
| --- | --- |
| [`navigationHistory`](web-contents/navigationhistory.md) <small>只读</small> | 后退和前进、跳到历史里的某一页、清掉历史 |
| [`ipc`](web-contents/ipc.md) <small>只读</small> | 应答网页用 `ipcRenderer.invoke()` 发来的请求 |
| [`session`](web-contents/session.md) <small>只读</small> | 这张网页的数据存在哪个存储分区里 |

## 实例方法

加载和导航：

| 方法 | 说明 |
| --- | --- |
| [`loadURL()`](web-contents/loadurl.md) | 加载一个地址。可以带请求头，或者用 POST 提交表单 |
| [`loadFile()`](web-contents/loadfile.md) | 加载一个本地的网页文件 |
| [`stop()`](web-contents/stop.md) | 停掉正在进行的加载 |
| [`reload()`](web-contents/reload.md) | 重新加载当前的地址 |

读网页的状态：

| 方法 | 说明 |
| --- | --- |
| [`getURL()`](web-contents/geturl.md) | 当前网页的地址 |
| [`getTitle()`](web-contents/gettitle.md) | 当前网页的标题 |
| [`isLoading()`](web-contents/isloading.md) | 是不是正在加载 |
| [`isCrashed()`](web-contents/iscrashed.md) | 网页的进程是不是已经没了 |

User-Agent：

| 方法 | 说明 |
| --- | --- |
| [`setUserAgent()`](web-contents/setuseragent.md) | 设网页的请求和 `navigator.userAgent` 用的 User-Agent |
| [`getUserAgent()`](web-contents/getuseragent.md) | 现在用的 User-Agent |

在网页里查找文字：

| 方法 | 说明 |
| --- | --- |
| [`findInPage()`](web-contents/findinpage.md) | 查找一段文字并高亮，结果用 `found-in-page` 送来 |
| [`stopFindInPage()`](web-contents/stopfindinpage.md) | 结束查找，去掉高亮 |

和网页交换数据：

| 方法 | 说明 |
| --- | --- |
| [`executeJavaScript()`](web-contents/executejavascript.md) | 在网页里执行一段代码，取回结果 |
| [`send()`](web-contents/send.md) | 给网页的预加载脚本发一条消息 |

销毁：

| 方法 | 说明 |
| --- | --- |
| [`close()`](web-contents/close.md) | 销毁这张网页 |
| [`isDestroyed()`](web-contents/isdestroyed.md) | 是不是已经销毁 |

还有继承自 `EventTarget` 的 `addEventListener()`、`removeEventListener()`、`dispatchEvent()`。

## 事件

用 `addEventListener()` 监听，视图自由时就能加监听器。事件名写错不会报错：它被当成自定义事件，永远不会被网页触发，所以写的时候对照下面的表。

| 事件 | 什么时候派发 |
| --- | --- |
| [`will-navigate`](web-contents/will-navigate-event.md) | 网页自己要跳到别的地址，还没开始跳。可以取消 |
| [`did-start-loading`](web-contents/did-start-loading-event.md) | 开始加载 |
| [`did-navigate`](web-contents/did-navigate-event.md) | 网页换成了一个新的文档 |
| [`did-finish-load`](web-contents/did-finish-load-event.md) | 加载完 |
| [`did-fail-load`](web-contents/did-fail-load-event.md) | 加载失败 |
| [`did-stop-loading`](web-contents/did-stop-loading-event.md) | 不再加载。成功、失败、被停掉都会派发 |
| [`page-title-updated`](web-contents/page-title-updated-event.md) | 标题变了 |
| [`console-message`](web-contents/console-message-event.md) | 网页调了 `console` 的方法，或者有异常没被捕获 |
| [`found-in-page`](web-contents/found-in-page-event.md) | 送来 `findInPage()` 的结果 |
| [`ipc-message`](web-contents/ipc-message-event.md) | 网页的预加载脚本调了 `ipcRenderer.send()` |
| [`preload-error`](web-contents/preload-error-event.md) | 预加载脚本执行时抛了异常 |
| [`render-process-gone`](web-contents/render-process-gone-event.md) | 显示网页的进程没了 |
| [`destroyed`](web-contents/destroyed-event.md) | 网页被 `close()` 销毁，或者随页面一起销毁 |

`will-navigate` 是唯一能取消的事件，在系统问的那一刻派发。其余事件派发时事情已经发生，`cancelable` 是 `false`，调 `preventDefault()` 没有效果。

一次成功的加载，四个加载事件的顺序是 `did-start-loading` → `did-navigate` → `did-finish-load` → `did-stop-loading`。用户在网页里点链接跳到别的页面、App 调 `reload()`、后退和前进，这几个事件同样会来。

## 没放进页面时

`WebView` 自由时没有网页：

| 成员 | 自由时 |
| --- | --- |
| `loadURL()`、`loadFile()`、`executeJavaScript()`、`send()`、`stop()`、`reload()`、`findInPage()`、`stopFindInPage()`，`navigationHistory` 的 `goBack()`、`goForward()`、`goToOffset()`、`goToIndex()`、`clear()` | 当场抛 `DOMException`，`name` 是 `InvalidStateError`：`Failed to execute 'loadURL': the view is not attached to an activity`，引号里是方法名 |
| `getURL()`、`getTitle()` | `''` |
| `isLoading()`，`navigationHistory` 的 `canGoBack()`、`canGoForward()`、`canGoToOffset()` | `false` |
| `navigationHistory.getActiveIndex()`、`navigationHistory.getEntryAtIndex()` | `null` |
| `navigationHistory.length()` | `0` |
| `navigationHistory.getAllEntries()` | 空数组 |
| `setUserAgent()`、`getUserAgent()` | 照常。设的 User-Agent 放进页面之后的第一次加载就用 |
| `isCrashed()`、`isDestroyed()`、`close()`、`session`、`ipc`、`navigationHistory`、监听事件 | 照常 |

## 销毁之后

调 [`close()`](web-contents/close.md) 之后，或者 `WebView` 所在的页面销毁之后，这张网页不能再用：

- `isDestroyed()` 是 `true`。
- 除了 `isDestroyed()`、`isCrashed()`、`close()`，其余方法，以及 `navigationHistory` 的方法，都当场抛 `DOMException`，`name` 是 `InvalidStateError`：`Failed to execute 'getURL' on 'WebContents': the web contents is destroyed`，引号里是方法名。
- 调 `close()` 时还没完成的 `loadURL()`、`loadFile()`、`executeJavaScript()`，`Promise` 以 `AbortError` 拒绝。
- `WebView` 本身还在原来的位置上，只是里面空了。不用了就像别的视图一样从树上拿掉。

销毁不能撤销，要再显示网页就新建一个 `WebView`。

## 网页的进程没了

网页在一个单独的进程里运行。这个进程崩溃，或者被系统结束来回收内存时，App 照常运行，`webContents` 上派发 [`render-process-gone`](web-contents/render-process-gone-event.md)。之后：

- `isCrashed()` 是 `true`。
- 加载、执行脚本、发消息、查找、`stop()`、`reload()`、后退前进、清历史都当场抛 `InvalidStateError`：`Failed to execute 'reload' on 'WebContents': the web page's process is gone; create a new WebView`，引号里是方法名。
- 还没完成的 `loadURL()`、`executeJavaScript()`，`Promise` 以 `AbortError` 拒绝。

这张网页不能恢复。要继续显示，把这个 `WebView` 从树上拿掉，新建一个放回去再加载。

## 值怎么传

`executeJavaScript()` 的结果、网页发来的消息的参数、`ipcRenderer.invoke()` 拿到的结果，都按 JSON 传。

| 值 | 传过来之后 |
| --- | --- |
| 数、字符串、布尔、`null`、数组、普通对象 | 原样。对象的成员顺序和网页里一样 |
| `undefined` | 单独一个值时还是 `undefined`；在对象里的那个成员没有了；在数组里变成 `null` |
| 日期 | 字符串，比如 `'1970-01-01T00:00:00.000Z'` |
| `NaN`、`Infinity` | `null` |
| `Map` | 空对象 `{}` |
| 函数 | 网页发的消息里带了函数，网页那边当场抛 `TypeError`；`executeJavaScript()` 的结果是函数时以 `TypeError` 拒绝 |
| DOM 节点 | `executeJavaScript()` 的结果是 DOM 节点时以 `TypeError` 拒绝 |

App 用 [`send()`](web-contents/send.md) 发给网页的参数不按这张表转换：发之前先检查，只能是 `null`、字符串、有限的数、布尔、数组和普通对象，日期、`Map`、`NaN`、函数这类值当场抛 `DataCloneError`。

## 本地网页

[`loadFile()`](web-contents/loadfile.md) 加载项目 `assets/` 下的网页时，地址是 `file:///android_asset/app/` 开头的。网页用相对路径引用的样式表、子目录里的脚本、上一级目录里的图片都加载得出来，地址里的 `?` 和 `#` 网页里读得到。App 自己写在手机上的网页文件用绝对路径加载。

## 示例

```js
application.addEventListener('activitycreate', async (e) => {
  const web = new WebView();
  e.activity.contentView = web;

  const contents = web.webContents;
  contents.addEventListener('did-fail-load', (event) => {
    console.log('加载失败', event.errorCode, event.validatedURL);
  });
  try {
    await contents.loadURL('https://example.com/');
    console.log(contents.getURL(), contents.isLoading());
  } catch (err) {
    console.log('没加载成功', err.name);
  }
});
```

**结果**

- 加载成功时屏幕上显示网页，控制台输出 `https://example.com/ false`。
- 加载失败时先输出 `加载失败`、错误码和地址，再输出 `没加载成功 NetworkError`。

## 对应的 Android API

`WebContents` 不是 Java 的类。Java 里加载、导航、回调都在 `android.webkit.WebView` 上，JS 里放在 `webContents` 上，成员名和事件名照 Electron 的 `webContents`。

| Java（`android.webkit.WebView`） | JS |
| --- | --- |
| `webView.loadUrl(url)` | `contents.loadURL(url)`，返回 `Promise` |
| `webView.loadUrl(url, headers)`、`postUrl(url, body)`、`loadDataWithBaseURL(…)` | `contents.loadURL(url, { extraHeaders, httpReferrer, postData, baseURLForDataURL })` |
| `webView.loadUrl("file:///android_asset/…")` | `contents.loadFile(path)` |
| `webView.getUrl()` / `getTitle()` | `contents.getURL()` / `getTitle()` |
| `webView.stopLoading()` / `reload()` | `contents.stop()` / `reload()` |
| `webView.canGoBack()` / `goBack()` | `contents.navigationHistory.canGoBack()` / `goBack()` |
| `webView.canGoBackOrForward(steps)` / `goBackOrForward(steps)` | `contents.navigationHistory.canGoToOffset(offset)` / `goToOffset(offset)` |
| `webView.copyBackForwardList()` | `contents.navigationHistory.getAllEntries()`、`getActiveIndex()` 这一组 |
| `webView.clearHistory()` | `contents.navigationHistory.clear()` |
| `webView.findAllAsync(text)` / `findNext(forward)` | `contents.findInPage(text, { findNext, forward })` |
| `webView.clearMatches()` | `contents.stopFindInPage('clearSelection')` |
| `webView.setFindListener(listener)` | `found-in-page` 事件 |
| `webView.getSettings().setUserAgentString(ua)` | `contents.setUserAgent(ua)` |
| `webView.evaluateJavascript(code, callback)` | `contents.executeJavaScript(code)`，返回 `Promise`，等表达式的 `Promise` |
| `WebViewClient.shouldOverrideUrlLoading()` | `will-navigate` 事件，返回 `true` 对应 `e.preventDefault()` |
| `WebViewClient.onPageStarted()` | `did-start-loading`、`did-navigate` 事件 |
| `WebViewClient.onPageFinished()` | `did-finish-load`、`did-stop-loading` 事件 |
| `WebViewClient.onReceivedError()` | `did-fail-load` 事件 |
| `WebViewClient.onReceivedHttpError()` | `did-navigate` 事件的 `httpResponseCode` |
| `WebViewClient.onRenderProcessGone()` | `render-process-gone` 事件 |
| `WebChromeClient.onReceivedTitle()` | `page-title-updated` 事件 |
| `WebChromeClient.onConsoleMessage()` | `console-message` 事件 |

## 参见

- [`WebView`](web-view.md)：装着这张网页的视图，以及预加载脚本、存储分区的说明
- [显示网页](../guides/web-pages.md)：加载、处理失败、限制跳转的完整写法
- [让网页和 App 互发消息](../guides/web-page-messaging.md)
- [`Session`](session.md)：读写网页的 cookie、清数据
