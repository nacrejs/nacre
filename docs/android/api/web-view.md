---
type: reference
native: android.webkit.WebView
status: partial
---

# `WebView`

**`WebView`** 表示一个显示网页的视图。把它放进页面，让它加载一个地址，网页就显示在它的范围里，用户可以在里面点链接、填表单、滚动。

`WebView` 只管视图本身：放在哪、多大、显示还是隐藏，都用[视图](view.md)的属性。视图里的那张网页是 [`WebContents`](web-contents.md)，从 [`webContents`](web-view/webcontents.md) 属性得到。加载地址、后退前进、监听加载过程、在网页里执行脚本、和网页互发消息，都在它上面。网页的 cookie、`localStorage` 和缓存存在哪里，由[存储分区](#存储分区)决定；App 读写 cookie、清数据用 [`Session`](session.md)。

`WebView` 里的子视图由系统管，所以它在 JS 里继承 `View`，不是 `ViewGroup`，没有 `addView()`。JS 的类可以继承它。

**继承关系**：`EventTarget` → [`View`](view.md) → `WebView`

怎么显示一张网页、处理加载失败、限制网页能去的地址，见指南[显示网页](../guides/web-pages.md)。网页和 App 互发消息，见[让网页和 App 互发消息](../guides/web-page-messaging.md)。cookie 和登录状态，见[管理网页的登录状态](../guides/web-login.md)。

## 构造函数

[`WebView()`](web-view/constructor.md)

创建一个自由的 `WebView`。可以指定存储分区、预加载脚本，以及网页自己的脚本执不执行，创建之后不能改。

## 静态属性

[`WebView.webContentsDebuggingEnabled`](web-view/webcontentsdebuggingenabled.md)

App 里的网页能不能在电脑上用 Chrome 的开发者工具检查。整个 App 一个开关，默认 `false`。

## 实例属性

还继承 [`View`](view.md) 的属性。`WebView` 常用的继承属性是 [`layout`](view/layout.md)、[`visibility`](view/visibility.md)。

| 属性 | 说明 |
| --- | --- |
| [`webContents`](web-view/webcontents.md) <small>只读</small> | 视图里的那张网页 |

## 实例方法

全部继承自 [`View`](view.md)。

## 事件

`WebView` 没有自己的事件。网页的事件（开始加载、加载完、加载失败、标题变了）都在 [`webContents`](web-contents.md#事件) 上。

## 放进页面之后才有网页

页面（Activity）是系统为 App 创建的窗口，见 [`Activity`](activity.md)。`WebView` 和别的视图一样，建出来是[自由](native-classes.md#视图建出来是自由的)的。放进页面的树之后，系统才在那个页面上建出网页。

| | 自由 | 放进页面之后 |
| --- | --- | --- |
| `loadURL()`、`executeJavaScript()`、`send()`、`reload()`、`stop()`、`goBack()` 这类动作 | 当场抛 `InvalidStateError`，比如 `Failed to execute 'loadURL': the view is not attached to an activity` | 执行 |
| `getURL()`、`getTitle()` | `''` | 网页现在的值 |
| `isLoading()`、`canGoBack()`、`canGoForward()` | `false` | 网页现在的值 |
| 监听 `webContents` 的事件 | 可以，放进页面之后开始收到 | 可以 |
| `webContents`、`session`、`ipc.handle()` | 照常用 | 照常用 |

所以要先把 `WebView` 放进页面，再加载。

- **从树上拿下来，网页不销毁。** 拿下来期间它又是自由的：读 `getURL()` 是空串，动作抛 `InvalidStateError`。放回同一个页面的树上，还是原来那张网页。
- **放进另一个页面，是一张新的网页。** 原来加载的内容、历史都没有了，要重新加载。
- **页面销毁时，用过它的网页跟着销毁。** `webContents` 上派发 [`destroyed`](web-contents/destroyed-event.md)，之后不能再用，要显示网页就在新的页面上新建一个 `WebView`。

## 网页内容不受信任

网页的内容来自服务器，网页里还可能引入第三方的脚本。App 不能假定网页里执行的代码是自己写的。

- **运行时不会把 App 的任何能力自动提供给网页。** 一张没有配预加载脚本的 `WebView`，网页里没有任何办法调用 App 的 JS、读 App 的文件或存储。它能做的只有普通网页能做的事。
- **消息通道是网页进入 App 的唯一入口。** 只有建 `WebView` 时用 `webPreferences.preload` 指定了[预加载脚本](#预加载脚本)，网页里才有消息通道。App 收到消息后做什么，完全由 App 自己的监听器决定。
- **预加载脚本和网页的脚本不隔离。** 两者在同一个环境里执行。网页里的任何脚本，包括第三方脚本，都可以调用预加载脚本提供的对象，也可以绕过它直接往消息通道里发消息。所以检查必须写在 App 这一侧。
- **`<iframe>` 里发来的消息 App 不接收。** 预加载脚本只在主文档里执行，`<iframe>` 里往通道里发的消息被丢掉。

从网页来的数据有三处：消息的频道名和参数、[`executeJavaScript()`](web-contents/executejavascript.md) 的结果、[`will-navigate`](web-contents/will-navigate-event.md) 事件里的地址。这三处都要当作不可信的输入，用之前检查类型和取值范围。写法见[在 App 这一侧检查每一条消息](../guides/web-page-messaging.md#在-app-这一侧检查每一条消息)。

## 预加载脚本

预加载脚本是建 `WebView` 时用 `webPreferences.preload` 指定的一个 JS 文件，一般放在项目的 `assets/` 下，和 App 一起打包；也可以是 App 写在手机上的文件，路径的写法见 [`WebView()`](web-view/constructor.md)。它在网页里执行，不在 App 的 JS 里执行，所以不能写进 `main.js`，也用不了 App 这边的任何对象。

| | |
| --- | --- |
| 什么时候执行 | 每张网页的文档开始加载时，在网页自己的任何脚本之前。那时还没有 `<body>` |
| 在哪里执行 | 只在主文档里。`<iframe>` 里不执行 |
| 换了网页 | 重新执行一遍 |
| 能用什么 | 网页里能用的一切（`document`、`window`），外加 `ipcRenderer` 和 `contextBridge` 两个名字。这两个名字不是网页的全局变量，网页自己的脚本里没有它们 |
| 网页用内容安全策略禁止了脚本 | 照常执行，消息照常收发。受限的只是网页自己的脚本 |
| 执行时抛了异常 | 抛之前的语句已经执行，网页照常加载，`webContents` 上派发 [`preload-error`](web-contents/preload-error-event.md) |

预加载脚本里写 `ipcRenderer` 和 `contextBridge` 的代码不参与 `@nacrejs/types` 的类型检查：它们只存在于网页里。

### `ipcRenderer`

网页那一头的消息通道。

| 成员 | 作用 |
| --- | --- |
| `send(channel, ...args)` | 给 App 发一条单向消息。App 那边派发 [`ipc-message`](web-contents/ipc-message-event.md)。参数里有函数或 Symbol 时当场抛 `TypeError` |
| `invoke(channel, ...args)` | 向 App 要一个结果，返回 `Promise`。App 用 [`ipc.handle()`](web-contents/ipc.md) 登记的处理函数的返回值就是兑现的值；处理函数抛了、或者 App 没登记这个频道，`Promise` 以 `Error` 拒绝 |
| `on(channel, listener)` | 收 App 用 [`send()`](web-contents/send.md) 发来的消息。`listener` 收到 `(event, ...args)`。返回 `ipcRenderer` |
| `addListener(channel, listener)` | 同 `on` |
| `once(channel, listener)` | 同 `on`，只收一次 |
| `off(channel, listener)` | 移除一个监听器。返回 `ipcRenderer` |
| `removeListener(channel, listener)` | 同 `off` |
| `removeAllListeners([channel])` | 移除一个频道的全部监听器；不传频道时移除所有频道的 |

`listener` 不是函数时抛 `TypeError: The listener must be a function`。`listener` 里抛的异常在网页的控制台里输出成错误，App 这边收到一条 `console-message`。

### `contextBridge`

| 成员 | 作用 |
| --- | --- |
| `exposeInMainWorld(key, api)` | 把 `api` 挂到网页的 `window[key]` 上。挂上之后网页不能把它换成别的值，但能修改 `api` 的成员。`window` 上已经有这个名字时抛 `Error: Cannot bind an API on top of an existing property on the window object` |

## 存储分区

存储分区是网页的 cookie、`localStorage`、IndexedDB 和缓存存放的那一份数据。建 `WebView` 时用 `webPreferences.partition` 指定用哪一个，之后不能改。

| `partition` 的值 | 数据存在哪 |
| --- | --- |
| 不写、空串或者 `'persist:'` | 默认的那一份。所有不写 `partition` 的网页共用 |
| `'persist:名字'` | 名字对应的那一份。写了同一个名字的网页共用 |

- 不同分区之间互相看不到数据（实测：`localStorage` 和 cookie）。
- 每个分区的数据都存在 App 自己的存储里，App 重启之后还在。
- 不带 `persist:` 的名字抛 `NotSupportedError`，见 [`WebView()`](web-view/constructor.md#异常)。

分区里的 cookie 由 App 读写、数据由 App 清掉，见 [`Session`](session.md)。

网页的 cookie 只属于网页。[`fetch`](fetch.md) 发请求时不带这些 cookie，也不存服务器回来的 cookie。

## 手机上的 WebView 版本

网页由手机上的 Android System WebView 显示。它是系统里负责显示网页的组件，和 Android 系统分开更新。下面几项要它的版本足够新，太旧时当场抛 `NotSupportedError`（返回 `Promise` 的方法以它拒绝），报错里写明缺的是哪一项：

- `webPreferences.preload`：预加载脚本和消息。
- `webPreferences.partition` 写了名字、[`session.fromPartition()`](session/frompartition.md) 写了名字：命名的分区。
- [`cookies.get()`](session/cookies-get.md)、[`cookies.remove()`](session/cookies-remove.md)：读 cookie。
- [`clearStorageData()`](session/clearstoragedata.md) 不带 `storages`：全清。

不用这几项的话，`WebView` 和 `webContents` 的其余成员照常能用。在 Pixel 6（Android 17，WebView 157）上这几项都能用。

## 网页里哪些功能和浏览器里不一样

| 网页里的功能 | 在 `WebView` 里 |
| --- | --- |
| 点链接、提交表单、脚本跳转 | 正常。App 可以用 [`will-navigate`](web-contents/will-navigate-event.md) 拦住 |
| 脚本 | 默认开着。建 `WebView` 时写 `webPreferences: { javascript: false }` 关掉 |
| `localStorage` | 开着，存在[存储分区](#存储分区)里 |
| 明文的 `http://` 地址 | `nacre.config.json` 的 `cleartextDomains` 里列出的主机可以加载，见[配置 App](../guides/project-config.md)。没列出的被系统拦截、加载失败 |
| `alert()`、`confirm()`、`prompt()` | 不显示对话框。`alert()` 立刻返回，`confirm()` 返回 `false`，`prompt()` 返回 `null`。 |
| 打开新窗口（`window.open`、`target="_blank"` 的链接） | 不打开新窗口。 |
| 网页的 `console` 输出 | 不出现在 App 的日志里。App 要看就监听 [`console-message`](web-contents/console-message-event.md) |

## 示例

### 占满屏幕的网页

从空白 App 开始，显示一张占满系统栏以内区域的网页，并把加载过程输出到控制台。

```js
application.addEventListener('activitycreate', (e) => {
  const activity = e.activity;
  const root = new LinearLayout();
  root.orientation = 'vertical';

  // 1. 建一个 WebView，宽高占满父视图
  const web = new WebView();
  web.layout = { width: 'matchParent', height: 'matchParent' };
  root.addView(web);
  activity.contentView = root;

  // 内容默认铺满整个屏幕。按状态栏和导航条的高度往里缩
  activity.addEventListener('windowinsetschange', () => {
    const insets = activity.windowInsets;
    if (insets === null) return;
    root.paddingTop = insets.systemBars.top;
    root.paddingBottom = insets.systemBars.bottom;
  });

  // 2. 网页的事都在 webContents 上
  const contents = web.webContents;
  contents.addEventListener('did-navigate', (event) => {
    console.log('到了', event.url);
  });
  contents.addEventListener('page-title-updated', (event) => {
    console.log('标题', event.title);
  });
  contents.addEventListener('did-fail-load', (event) => {
    console.log('加载失败', event.errorCode, event.validatedURL);
  });

  // 3. 放进页面之后才能加载。返回的 Promise 在加载完时兑现
  contents.loadURL('https://example.com/').then(() => {
    console.log('加载完', contents.getURL());
  }, () => {});
});
```

**效果**

- 屏幕上显示 example.com 的网页，上边在状态栏下面，下边在导航条上面。
- 控制台输出 `到了 https://example.com/`、`加载完 https://example.com/` 和 `标题 Example Domain`。标题那一行可能在「加载完」之后才出现。
- 加载失败时输出 `加载失败`、错误码和地址，比如域名解析不了时错误码是 `-2`。

### 用独立的分区

```js
const shop = new WebView({ webPreferences: { partition: 'persist:shop' } });
const other = new WebView();
console.log(shop.webContents.session === session.fromPartition('persist:shop'));
console.log(other.webContents.session === session.defaultSession);
```

**结果**：输出两次 `true`。`shop` 的数据存在 `persist:shop` 那一份里，和默认分区隔开。

## 对应的 Android API

| Java | JS |
| --- | --- |
| `new WebView(context)` | `new WebView()` |
| `webView.getSettings().setJavaScriptEnabled(true)`、`setDomStorageEnabled(true)` | 默认就是这样 |
| `webView.getSettings().setJavaScriptEnabled(false)` | `new WebView({ webPreferences: { javascript: false } })` |
| `WebView.setWebContentsDebuggingEnabled(enabled)` | `WebView.webContentsDebuggingEnabled = enabled` |
| `WebViewCompat.setProfile(webView, name)`（AndroidX `webkit`） | `new WebView({ webPreferences: { partition: 'persist:name' } })` |
| `WebViewCompat.addDocumentStartJavaScript(…)` 加 `WebViewCompat.addWebMessageListener(…)`（AndroidX `webkit`） | `new WebView({ webPreferences: { preload } })` |
| `WebViewClient`、`WebChromeClient` 的回调 | `webContents` 上的事件 |

`webContents`、`session` 这一组的名字和写法照 Electron。

## 参见

- [显示网页](../guides/web-pages.md)：加载、处理失败、限制跳转、本地网页的完整写法
- [让网页和 App 互发消息](../guides/web-page-messaging.md)：预加载脚本和消息的完整写法
- [`WebContents`](web-contents.md)：视图里的那张网页，加载和事件都在它上面
- [`Session`](session.md)：读写网页的 cookie、清数据
- [`View`](view.md)：`WebView` 的位置、大小、显示隐藏都用它的成员
- [`fetch`](fetch.md)：只要数据、不需要显示网页时用它
