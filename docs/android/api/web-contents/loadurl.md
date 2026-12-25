---
type: reference
native: "android.webkit.WebView#loadUrl"
---

# `WebContents`：`loadURL()` 方法

**`loadURL()`** 方法让网页加载一个地址。可以带上请求头、`Referer`，用 POST 提交表单，或者给 `data:` 地址指定基础地址。返回的 `Promise` 在加载完时兑现。

## 语法

```
loadURL(url)
loadURL(url, { extraHeaders, httpReferrer, postData, baseURLForDataURL })
```

### 参数

**`url`**

要加载的地址，字符串，必须带协议，比如 `https:`、`http:`、`file:`、`data:`。按 `String()` 转换。

要显示一段 HTML 字符串，把它写成 `data:` 地址：`'data:text/html;charset=utf-8,' + encodeURIComponent(html)`。

明文的 `http://` 地址只有 `nacre.config.json` 的 `cleartextDomains` 里列出的主机能加载，见[配置 App](../../guides/project-config.md)。

**`options`**

可选，对象。整个 options 是 `null` 或 `undefined` 时等于空对象；值是 `undefined` 的成员当作没给。选项写错时返回的 `Promise` 被拒绝，不发起加载，见[异常](#异常)。

**`options.extraHeaders`**

可选，字符串，按 `String()` 转换。加在这一次加载的请求上的请求头，一行一个 `'名字: 值'`，行之间用 `'\n'` 隔开（`'\r\n'` 也可以），空行跳过，名字和值两边的空白去掉。比如 `'X-Token: abc\nAccept-Language: zh-CN'`。

**`options.httpReferrer`**

可选，字符串，按 `String()` 转换，必须是完整的地址。作为 `Referer` 请求头发出去。`extraHeaders` 里也写了 `Referer` 时，以 `httpReferrer` 为准。

发不发、发多少照网页默认的来源策略（`strict-origin-when-cross-origin`），`extraHeaders` 里写的 `Referer` 也一样：

- 和要加载的地址同源：原样发出去。
- 不同源：只发源，比如 `http://example.com/from` 发成 `http://example.com/`。
- 从 `https://` 的地址去 `http://` 的地址：不发。

**`options.postData`**

可选，一个数组（或者别的可迭代对象），每一项是 `{ type: 'rawData', bytes }`，`bytes` 是 `ArrayBuffer`、类型化数组（比如 `Uint8Array`）或者 `DataView`。给了就用 POST 发这一次请求，请求体是各项的字节按顺序接起来；空数组发一个空的请求体。

`Content-Type` 总是 `application/x-www-form-urlencoded`，所以请求体要写成表单的格式，比如 `a=1&b=2`。Android 发 POST 时只收地址和请求体，所以 `postData` 有两个限制：

- 不能和 `extraHeaders`、`httpReferrer` 一起给。
- 每一项只能是 `'rawData'`，不能是 `'file'`。

**`options.baseURLForDataURL`**

可选，字符串，按 `String()` 转换，必须是完整的地址。只对 `data:` 地址起作用，别的地址忽略它：

- 网页里的相对路径按它解析，网页的 `document.baseURI` 是它。目录要以 `/` 结尾。
- 加载之后 [`getURL()`](geturl.md) 读出的是它，不是 `data:` 地址。
- `data:` 地址里的内容按 UTF-8 读。

### 返回值

`Promise<void>`。

| 情况 | 结果 |
| --- | --- |
| 加载完 | 兑现，值是 `undefined`。兑现时这一次加载的事件都已经派发过了 |
| 和现在的地址只差 `#` 后面的部分（比如从 `page.html` 到 `page.html#part`） | 网页里的地址换好就兑现（这时 `location.hash` 已经是新的）。网页不重新加载，里面的变量和状态都还在，也不派发加载的事件 |
| 服务器返回 404、500 等 | 兑现。错误页照常加载完。状态码在 [`did-navigate`](did-navigate-event.md) 事件的 `httpResponseCode` 上 |
| 地址不是一个完整的地址（没带协议、空串） | 以 `TypeError` 拒绝：`loadURL: the url is invalid`。不发起加载 |
| 选项写错 | 以 `TypeError` 或 `DOMException`（`name` 是 `'NotSupportedError'`）拒绝，不发起加载。原文见[异常](#异常) |
| 网页的主文档加载失败（域名解析不了、没有网络、连不上） | 以 `DOMException` 拒绝，`name` 是 `'NetworkError'` |
| 被 [`stop()`](stop.md) 停掉 | 以 `DOMException` 拒绝，`name` 是 `'AbortError'` |
| 被另一次加载取代（连着调两次 `loadURL()`） | 前一次以 `DOMException` 拒绝，`name` 是 `'AbortError'`；后一次照常兑现 |
| 加载中途被 [`close()`](close.md) 销毁 | 以 `DOMException` 拒绝，`name` 是 `'AbortError'` |
| 加载中途网页所在的页面关闭了 | 以 `DOMException` 拒绝，`name` 是 `'AbortError'` |
| 加载中途网页的进程没了 | 以 `DOMException` 拒绝，`name` 是 `'AbortError'` |

`NetworkError` 的 `cause` 是一个 `Error`，带着系统给的原值：

- `cause.name`：`'WebResourceError'`。
- `cause.code`：系统的错误码，和 [`did-fail-load`](did-fail-load-event.md) 的 `errorCode` 是同一个数，比如域名解析不了是 `-2`。
- `cause.message`：系统给的说明，只适合打日志。

失败时同时派发 [`did-fail-load`](did-fail-load-event.md)，带的信息和拒绝的错误相同。

不接这个 `Promise`、只监听事件也可以：失败时不会多出一条未处理的拒绝。

### 异常

**`DOMException`**

`name` 是 `InvalidStateError`，当场抛，不返回 `Promise`：

- `WebView` 还没放进页面：`Failed to execute 'loadURL': the view is not attached to an activity`。
- 网页已经销毁：`Failed to execute 'loadURL' on 'WebContents': the web contents is destroyed`。
- 网页的进程没了：`Failed to execute 'loadURL' on 'WebContents': the web page's process is gone; create a new WebView`。

选项写错时不当场抛，返回的 `Promise` 被拒绝：

**`TypeError`**

- options 不是对象：`loadURL: parameter 2 is not of type 'object'.`
- `extraHeaders` 里有一行不是 `名字: 值`：`loadURL: extraHeaders: "X-Token" is not a "Name: value" line`，引号里是那一行。
- `httpReferrer` 不是完整的地址：`loadURL: httpReferrer is not a valid URL: "from"`，引号里是传进来的值。
- `baseURLForDataURL` 不是完整的地址：`loadURL: baseURLForDataURL is not a valid URL: "docs/"`，引号里是传进来的值。
- 给了 `baseURLForDataURL`，`data:` 地址里没有逗号：`loadURL: the data: URL has no comma`。
- `postData` 不是数组：`loadURL: postData must be an array, got "a=1"`，最后是传进来的值。
- `postData` 的一项不是对象：`loadURL: postData: each item must be an object, got 1`。
- `type` 写错：`loadURL: postData: type has no value "blob"; expected one of: "rawData", "file"`。
- `bytes` 不是二进制数据：`loadURL: postData: bytes must be an ArrayBuffer or a typed array, got "a=1"`。

**`DOMException`**

`name` 是 `NotSupportedError`：

- `postData` 和 `extraHeaders` 一起给：`loadURL: postData cannot be sent with extraHeaders on Android`。
- `postData` 和 `httpReferrer` 一起给：`loadURL: postData cannot be sent with httpReferrer on Android`。
- `postData` 里有 `type: 'file'` 的一项：`loadURL: postData of type 'file' is not supported on Android`。

## 说明

加载过程中依次派发 `did-start-loading`、`did-navigate`、`did-finish-load`、`did-stop-loading`。[`isLoading()`](isloading.md) 从 `did-start-loading` 起是 `true`，调用之后系统还没开始加载的那一小段时间里还是 `false`。

App 调 `loadURL()` 发起的加载不派发 [`will-navigate`](will-navigate-event.md)。

加载失败时网页停在原来那一页，[`getURL()`](geturl.md) 还是原来的地址，不显示错误页。

## 示例

### 等加载完

```js
application.addEventListener('activitycreate', async (e) => {
  const web = new WebView();
  e.activity.contentView = web;
  await web.webContents.loadURL('https://example.com/');
  console.log('加载完', web.webContents.getURL());
});
```

**结果**：控制台输出 `加载完 https://example.com/`。

### 处理加载失败

```js
/** @param {WebContents} contents */
async function open(contents) {
  try {
    await contents.loadURL('https://no-such-host.invalid/');
  } catch (err) {
    const code = err.cause instanceof Error ? /** @type {any} */ (err.cause).code : null;
    console.log(err.name, code);
  }
}
```

**结果**

- 对一张放进了页面的网页调 `open()`，控制台输出 `NetworkError -2`。
- 网页停在原来那一页。
- 同时派发一次 `did-fail-load`，它的 `errorCode` 是 `-2`，`validatedURL` 是 `https://no-such-host.invalid/`。

### 显示一段 HTML

```js
/** @param {WebContents} contents */
async function showHTML(contents) {
  const html = '<!doctype html><meta name="viewport" content="width=device-width">' +
    '<title>协议</title><h3>用户协议</h3><p>……</p>';
  await contents.loadURL('data:text/html;charset=utf-8,' + encodeURIComponent(html));
  console.log(contents.getTitle());
}
```

**结果**：网页显示这段 HTML，控制台输出 `协议`。

### 带上请求头

```js
/** @param {WebContents} contents */
async function openWithToken(contents) {
  await contents.loadURL('https://example.com/account', {
    extraHeaders: 'X-Token: abc123\nAccept-Language: zh-CN',
    httpReferrer: 'https://example.com/',
  });
}
```

**效果**：加载 `https://example.com/account` 的请求带着 `X-Token: abc123`、`Accept-Language: zh-CN` 和 `Referer: https://example.com/` 三个请求头。

### 用 POST 提交表单

```js
/** @param {WebContents} contents */
async function submitForm(contents) {
  const body = new TextEncoder().encode('user=ann&lang=zh');
  await contents.loadURL('https://example.com/login', {
    postData: [{ type: 'rawData', bytes: body }],
  });
}
```

**效果**：网页用 POST 请求 `https://example.com/login`，请求体是 `user=ann&lang=zh`，`Content-Type` 是 `application/x-www-form-urlencoded`。网页显示服务器回的内容。

### 给一段 HTML 指定基础地址

```js
/** @param {WebContents} contents */
async function showWithBase(contents) {
  const html = '<!doctype html><title>说明</title><img src="logo.png">';
  await contents.loadURL('data:text/html;charset=utf-8,' + encodeURIComponent(html), {
    baseURLForDataURL: 'https://example.com/assets/',
  });
  console.log(contents.getURL());
}
```

**结果**：网页显示这段 HTML，`document.baseURI` 是 `https://example.com/assets/`，`<img>` 的 `logo.png` 按它解析成 `https://example.com/assets/logo.png`。控制台输出 `https://example.com/assets/`。

## 对应的 Android API

| 写法 | Android |
| --- | --- |
| 不带选项 | `WebView.loadUrl(String)` |
| `extraHeaders`、`httpReferrer` | `WebView.loadUrl(String, Map<String, String>)`，`httpReferrer` 作为 map 里的 `Referer` |
| `postData` | `WebView.postUrl(String, byte[])`。Java 只收地址和请求体，所以不能带请求头 |
| `baseURLForDataURL` | `WebView.loadDataWithBaseURL(baseUrl, data, mimeType, null, historyUrl)`，`data` 是 `data:` 地址里的内容，`historyUrl` 也是基础地址 |

Java 没有返回值，结果靠 `WebViewClient` 的回调得知；JS 里返回一个 `Promise`，回调变成 `webContents` 上的事件。选项的名字和写法照 Electron 的 `contents.loadURL()`。

## 参见

- [`loadFile()`](loadfile.md)：加载本地的网页文件
- [`did-fail-load`](did-fail-load-event.md)：错误码
- [处理加载失败](../../guides/web-pages.md#处理加载失败)
