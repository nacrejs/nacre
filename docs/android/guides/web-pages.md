# 显示网页

这一篇讲怎么用 [`WebView`](../api/web-view.md) 在 App 里显示网页：加载地址和本地文件、处理加载失败、后退前进、限制网页能去的地址、读网页里的内容、销毁和进程没了之后恢复。加载、事件和后退前进都在 [`WebContents`](../api/web-contents.md) 上。

网页要调用 App 的功能、App 要通知网页，见另一篇[让网页和 App 互发消息](web-page-messaging.md)。网页的 cookie 和登录状态见[管理网页的登录状态](web-login.md)。

## 推荐的做法

- **先把 `WebView` 放进页面，再加载。** 页面（Activity）是系统为 App 创建的窗口。`WebView` 建出来时不属于任何页面，这时加载会当场抛 `InvalidStateError`。界面在 `activitycreate` 事件里建，见[处理页面和它的生命周期](activities.md)。
- **要知道自己发起的那一次加载的结果，用 `loadURL()` 返回的 Promise。** 要连同用户点链接引起的加载一起处理时，监听事件。
- **用 `will-navigate` 限制网页能去的地址。** 配了预加载脚本的 `WebView` 尤其需要：网页一旦跳到别的站点，那个站点的脚本同样拿得到消息通道。
- **用 `https://`。** 明文的 `http://` 地址只有在 `nacre.config.json` 的 `cleartextDomains` 里列出的主机才能加载，见[加载明文 http 的地址](#加载明文-http-的地址)。
- **不用的网页调 `close()`。** 显示网页占的内存比普通视图多得多。
- **网页的进程没了，换一个新的 `WebView`。** 原来那张网页不能再用，`reload()` 也会抛。

## 第一张网页

从空白 App 开始，显示一张占满系统栏以内区域的网页，并把加载过程输出到控制台。

```js
application.addEventListener('activitycreate', (e) => {
  const activity = e.activity;
  const root = new LinearLayout();
  root.orientation = 'vertical';

  // 1. 建一个 WebView，宽高占满父视图，放进页面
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

  // 3. 加载。返回的 Promise 在加载完时兑现
  contents.loadURL('https://example.com/').then(() => {
    console.log('加载完', contents.getURL());
  }, () => {});
});
```

**效果**

- 屏幕上显示 example.com 的网页，上边在状态栏下面，下边在导航条上面。
- 控制台输出 `到了 https://example.com/`、`加载完 https://example.com/` 和 `标题 Example Domain`。标题那一行可能在「加载完」之后才出现。
- 加载失败时输出 `加载失败`、错误码和地址，比如域名解析不了时错误码是 `-2`。

三步分别是：建 `WebView` 并放进页面、在 `webContents` 上监听事件、加载。下面各节沿用这里的 `activity`、`web` 和 `contents`，并假定 `web` 已经放进页面。单独试某一节时，先写下面几行，再接着写那一节的代码：

```js
const activity = application.activities[0];
const web = new WebView();
if (activity !== undefined) activity.contentView = web;
const contents = web.webContents;
```

## 知道加载到哪一步了

```js
contents.addEventListener('did-start-loading', () => console.log('开始加载'));
contents.addEventListener('did-navigate', (e) => console.log('换到了', e.url));
contents.addEventListener('did-finish-load', () => console.log('加载完'));
contents.addEventListener('did-stop-loading', () => console.log('不再加载'));
await contents.loadURL('https://example.com/');
console.log('Promise 兑现了', contents.isLoading());
```

**效果**

- 四个事件各来一次，顺序是 `did-start-loading` → `did-navigate` → `did-finish-load` → `did-stop-loading`。
- 四个事件都在 Promise 兑现之前来，最后输出 `Promise 兑现了 false`。
- 用户在网页里点链接跳到别的页面、App 调 `reload()`、后退和前进，这四个事件同样会来。
- 只改了地址里 `#` 后面的部分时，网页不重新加载，这四个事件都不来，`loadURL()` 照样兑现。

显示加载指示用 [`did-start-loading`](../api/web-contents/did-start-loading-event.md) 和 [`did-stop-loading`](../api/web-contents/did-stop-loading-event.md) 这一对：成功、失败、被停掉，`did-stop-loading` 都会来。

## 处理加载失败

加载失败时，`loadURL()` 返回的 Promise 被拒绝，同时派发 [`did-fail-load`](../api/web-contents/did-fail-load-event.md) 事件，事件在前。拒绝的是一个 `DOMException`，`name` 是 `'NetworkError'`；系统的错误码在它的 `cause.code` 上，和事件的 `errorCode` 是同一个数。只关心自己发起的这一次加载时用 Promise；要连同用户点链接引起的加载失败一起处理时，监听事件。

```js
try {
  await contents.loadURL('https://no-such-host.invalid/');
} catch (err) {
  console.log(err.name, err.cause ? err.cause.code : null);
}
```

**效果**

- 控制台输出 `NetworkError -2`。`-2` 是域名解析不了。
- 网页停在原来那一页，不显示错误页。要告诉用户加载失败，得自己显示提示。
- 同时派发一次 `did-fail-load`，它的 `errorCode` 是 `-2`，`validatedURL` 是 `https://no-such-host.invalid/`。之后来 `did-stop-loading`，不来 `did-finish-load`。

只监听事件、不接 Promise 也可以：失败时不会多出一条未处理的拒绝。

加载被别的加载顶掉（上一次还没完又调了 `loadURL()`）、被 `stop()` 停掉时，Promise 以 `AbortError` 拒绝。

服务器返回 404、500 **不算失败**：错误页照常加载完，Promise 兑现。状态码从 [`did-navigate`](../api/web-contents/did-navigate-event.md) 事件的 `httpResponseCode` 读：

```js
contents.addEventListener('did-navigate', (e) => {
  if (e.httpResponseCode !== null) console.log('服务器返回了', e.httpResponseCode);
});
```

**效果**：加载一个返回 404 的地址时，控制台输出 `服务器返回了 404`。正常返回的网页 `httpResponseCode` 是 `null`，什么都不输出。

## 显示网页的标题

```js
const heading = new TextView();
contents.addEventListener('page-title-updated', (e) => {
  heading.text = e.title;
});
```

**效果**：放进页面后，`heading` 显示网页的标题，网页的标题变了它跟着变。

> **注意**：不要在 `did-finish-load` 里或者 `loadURL()` 兑现之后马上读 `getTitle()`。标题可能在「加载完」之后才到，这时可能还读不到新的标题。要标题就监听 [`page-title-updated`](../api/web-contents/page-title-updated-event.md)。

## 后退、前进、刷新

```js
const history = contents.navigationHistory;
if (history.canGoBack()) history.goBack();
```

**效果**：有上一页时网页退回上一页，派发一轮加载事件。没有上一页时什么都不做。

前进用 `history.goForward()`，刷新用 `contents.reload()`。这三个都不派发 `will-navigate`，也不返回 Promise：要知道什么时候加载完，听 `did-stop-loading`。

让 Android 的返回键和返回手势先让网页后退：

```js
activity.handlesBack = true;
activity.addEventListener('back', () => {
  if (contents.navigationHistory.canGoBack()) contents.navigationHistory.goBack();
});
```

**效果**：用户按返回键或者做返回手势时，网页能后退就后退。退到第一页之后返回什么都不做；要在这时关掉 App 或者回到上一个界面，在监听器里自己写。返回键的写法见[处理返回键和返回手势](back.md)。

## 停掉正在进行的加载

```js
const loading = contents.loadURL('https://example.com/large-page');
setTimeout(() => contents.stop(), 300);
loading.catch((err) => console.log(err.name));
```

**效果**：300 毫秒时还没加载完的话，加载停下，控制台输出 `AbortError`。

## 只允许网页跳到自己的域名

网页里的链接、表单和脚本都能让网页跳走。[`will-navigate`](../api/web-contents/will-navigate-event.md) 在网页自己要跳、还没开始跳时派发，调 `preventDefault()` 就不跳。

```js
contents.addEventListener('will-navigate', (e) => {
  const target = new URL(e.url);
  if (target.protocol !== 'https:' || target.hostname !== 'my.app') {
    e.preventDefault();
    console.log('拦住了', e.url);
  }
});
```

**效果**

- 网页要跳到 `https://other.site/`：控制台输出 `拦住了 https://other.site/`，网页留在原地，一个加载事件都不派发。
- 跳到 `https://my.app/` 下面的地址：照常跳转。

`will-navigate` 只管网页自己发起的、整张网页的跳转。App 调 `loadURL()`、`loadFile()`、`reload()`、后退前进，网页的脚本调 `history.back()`，`<iframe>` 里的跳转，只改 `#` 后面的部分，都不派发它。

比较地址时用 [`URL`](../api/url.md) 解析之后比协议和主机名。要只比字符串前缀，前缀要带上主机名后面的 `/`（`'https://my.app/'`），否则 `https://my.app.evil.example/` 也对得上。

## 处理电话和自定义协议的链接

网页里 `tel:`、`mailto:` 这类链接，和自己 App 的自定义协议（比如 `myapp://`）的链接，也会派发 `will-navigate`，`e.url` 原样给。拦下来交给系统或者自己处理：

```js
contents.addEventListener('will-navigate', (e) => {
  const scheme = new URL(e.url).protocol;
  if (scheme === 'tel:' || scheme === 'mailto:') {
    e.preventDefault();
    application.openURL(e.url);
  } else if (scheme === 'myapp:') {
    e.preventDefault();
    console.log('网页要 App 打开', e.url);
  }
});
```

**效果**

- 点 `tel:10086` 的链接：网页留在原地，不派发 `did-fail-load`，地址交给系统。
- 点 `myapp://order/42` 的链接：网页留在原地，控制台输出 `网页要 App 打开 myapp://order/42`。

## 要先查一下再决定放不放行

放不放行在监听器**返回的那一刻**就定了，`await` 之后再调 `preventDefault()` 没有效果。要异步查一下（比如问服务器这个地址能不能打开）时，先拦住，查完再自己加载：

```js
/** @param {string} url */
async function isAllowed(url) {
  const response = await fetch('https://my.app/api/allow?url=' + encodeURIComponent(url));
  return response.ok;
}

contents.addEventListener('will-navigate', (e) => {
  e.preventDefault();
  const url = e.url;
  isAllowed(url).then((ok) => {
    if (ok) contents.loadURL(url);
  }, () => {});
});
```

**效果**：网页每次要跳转都先停在原地。服务器说可以，网页跳过去；否则留在原地。App 自己调的 `loadURL()` 不再派发 `will-navigate`，所以不会又被拦一次。

## 加载打包进 App 的网页

把网页放在项目的 `assets/` 下，和 App 一起打包，用 [`loadFile()`](../api/web-contents/loadfile.md) 加载。相对路径从 `assets/` 算起：

```js
await contents.loadFile('web/help.html', { query: { topic: 'fees' }, hash: 'refund' });
console.log(contents.getURL());
```

**效果**：项目里有 `assets/web/help.html` 时，网页显示出来，不用联网。控制台输出 `file:///android_asset/app/web/help.html?topic=fees#refund`。网页用相对路径引用的样式表、脚本、图片都加载得出来，`?` 和 `#` 后面的部分网页里读得到。

`assets/` 里没有这个文件时，Promise 以 `NetworkError` 拒绝。

## 加载 App 自己写下的网页

App 下载或者生成的网页文件，先写进 [`application.fileSystem`](../api/file-system.md) 的目录，再用绝对路径加载：

```js
const fs = application.fileSystem;
const path = fs.files + '/pages/notice.html';
await fs.makeDirectory(fs.files + '/pages');
await fs.writeText(path, '<!doctype html><title>公告</title><h1>公告</h1>');
await contents.loadFile(path);
console.log(contents.getTitle(), contents.getURL() === 'file://' + path);
```

**效果**：网页显示「公告」，控制台输出 `公告 true`。

只是要显示一小段 HTML 时，也可以不写文件，用 `data:` 地址：`contents.loadURL('data:text/html;charset=utf-8,' + encodeURIComponent(html))`。

## 读网页里的内容

[`executeJavaScript()`](../api/web-contents/executejavascript.md) 在网页里执行一段代码，把结果带回来。代码是一个表达式时，结果是 Promise 的会等它：

```js
const title = await contents.executeJavaScript('document.title');
const links = await contents.executeJavaScript('[...document.links].map((a) => a.href)');
console.log(title, Array.isArray(links) ? links.length : 0);
```

**效果**：控制台输出网页的标题和网页里链接的个数。

- 结果按 JSON 带回来：数、字符串、布尔、`null`、数组、普通对象原样到；日期变成字符串；结果是函数或者 DOM 节点时 Promise 以 `TypeError` 拒绝。全部规则见[值怎么传](../api/web-contents.md#值怎么传)。
- 网页里抛了异常、代码有语法错，Promise 被拒绝。
- 结果来自网页，属于不可信的输入。用之前检查类型，比如上面先判断 `links` 是不是数组。

也可以用它改网页：

```js
await contents.executeJavaScript('document.body.style.background = "#fff8e1"');
```

**效果**：网页的背景变成浅黄色。

## 加载明文 http 的地址

Android 默认拦截明文的 `http://` 地址。要加载的话，把主机名写进项目 `nacre.config.json` 的 `cleartextDomains`：

```json
{
  "cleartextDomains": ["192.168.1.20", "intranet.example.com"]
}
```

**效果**：重新生成工程、重新编译之后，`WebView` 能加载这两个主机的 `http://` 地址。别的主机的 `http://` 地址仍然被拦截，加载失败。

写法的细节见[配置 App](project-config.md)。

## 让几张网页共用或者隔离登录状态

建 `WebView` 时用 `webPreferences.partition` 指定存储分区。同一个分区的网页共用 cookie 和 `localStorage`，不同分区的互相看不到：

```js
const shopA = new WebView({ webPreferences: { partition: 'persist:account-a' } });
const shopB = new WebView({ webPreferences: { partition: 'persist:account-b' } });
console.log(shopA.webContents.session === shopB.webContents.session);
```

**结果**：控制台输出 `false`。两张网页各自登录各自的账号，互不影响。

分区名必须以 `persist:` 开头，建好之后不能改。读写分区里的 cookie、清数据见[管理网页的登录状态](web-login.md)。

## 销毁一张网页

```js
contents.addEventListener('destroyed', () => console.log('网页销毁了'));
contents.close();
const parent = web.parent;
if (parent instanceof ViewGroup) parent.removeView(web);
console.log(contents.isDestroyed());
```

**效果**：控制台输出 `网页销毁了` 和 `true`，`WebView` 从界面上拿掉。之后除了 `isDestroyed()`、`isCrashed()`、`close()`，`contents` 的方法都当场抛 `InvalidStateError`。还没完成的 `loadURL()`、`executeJavaScript()` 以 `AbortError` 拒绝。

`close()` 只销毁网页，`WebView` 还留在原来的位置上、里面空了，所以要自己从树上拿掉。页面销毁时，上面的网页跟着销毁。

## 网页的进程没了之后恢复

网页在一个单独的进程里运行。这个进程崩溃，或者被系统结束来回收内存时，App 照常运行，`webContents` 上派发 [`render-process-gone`](../api/web-contents/render-process-gone-event.md)。之后这张网页不能再用：`reload()`、`loadURL()` 都当场抛 `InvalidStateError`。要继续显示，换一个新的 `WebView`：

```js
/** @param {WebView} oldWeb @param {string} url */
function replaceWhenGone(oldWeb, url) {
  oldWeb.webContents.addEventListener('render-process-gone', (e) => {
    console.log('网页的进程没了', e.reason);
    const parent = oldWeb.parent;
    if (!(parent instanceof ViewGroup)) return;
    const index = parent.children.indexOf(oldWeb);
    const fresh = new WebView();
    fresh.layout = { width: 'matchParent', height: 'matchParent' };
    parent.removeView(oldWeb);
    parent.addView(fresh, { index });
    fresh.webContents.loadURL(url).catch(() => {});
    replaceWhenGone(fresh, url);
  });
}
```

**效果**：网页的进程没了时，控制台输出原因（`'crashed'` 或 `'killed'`），原来的 `WebView` 被拿掉，同一个位置换成一个新的，重新加载那个地址。新的 `WebView` 要用原来的分区和预加载脚本时，建的时候写上同样的 `webPreferences`。

## 参见

- [`WebView`](../api/web-view.md)：放进页面、网页内容不受信任、手机上的 WebView 版本
- [`WebContents`](../api/web-contents.md)：加载、事件、执行脚本
- [让网页和 App 互发消息](web-page-messaging.md)
- [管理网页的登录状态](web-login.md)
- [处理返回键和返回手势](back.md)
