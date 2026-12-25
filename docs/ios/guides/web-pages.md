# 显示网页

这一篇讲怎么用原生 [`WKWebView`](../api/wk-web-view.md) 在 App 里显示网页：加载地址、本地 HTML 文件和 HTML 字符串、监听导航过程、后退前进、拦截导航，以及执行网页内的 JavaScript。

网页怎么用 `WKUserScript` 和消息通道给 App 发消息，见[让网页和 App 互发消息](web-page-messaging.md)。登录状态与 cookie 管理，见[管理网页的登录状态](web-login.md)。

## 推荐的做法

- **用约束让 `WKWebView` 占满安全区。** 安全区是屏幕上不会被状态栏和底部横条挡住的区域。
- **通过事件观察导航。** `loadRequest()`、`loadFileURL()`、`loadHTMLString()` 都是同步发起加载、不返回 Promise，加载结果看 [`start` / `commit` / `finish` / `fail`](../api/wk-web-view.md#事件)。
- **用 `beforenavigate` 限制跳转。** 需要拦截外链或自定义协议（如 `tel:`）时，在 `beforenavigate` 事件里调 `event.preventDefault()`。
- **优先使用 `https://`。** iOS 默认拦截明文 `http://` 地址。

## 第一张网页

从空白 App 开始，把 `WKWebView` 铺到安全区并加载网页：

```js
application.addEventListener('sceneconnect', (e) => {
  const win = new UIWindow(e.scene);
  const page = new UIViewController();
  page.view.backgroundColor = UIColor.systemBackgroundColor;
  win.rootViewController = page;
  win.makeKeyAndVisible();

  const web = new WKWebView();
  web.translatesAutoresizingMaskIntoConstraints = false;
  page.view.addSubview(web);
  const safe = page.view.safeAreaLayoutGuide;
  NSLayoutConstraint.activateConstraints([
    web.topAnchor.constraintEqualToAnchor(safe.topAnchor),
    web.bottomAnchor.constraintEqualToAnchor(safe.bottomAnchor),
    web.leadingAnchor.constraintEqualToAnchor(safe.leadingAnchor),
    web.trailingAnchor.constraintEqualToAnchor(safe.trailingAnchor),
  ]);

  web.addEventListener('commit', (event) => {
    console.log('已提交', web.URL, '状态码', event.statusCode);
  });
  web.addEventListener('titlechange', () => {
    console.log('标题', web.title);
  });
  web.addEventListener('fail', (event) => {
    console.log('加载失败', event.errorCode, event.errorDescription, event.url);
  });

  web.loadRequest('https://example.com/');
});
```

## 加载本地 HTML 与 HTML 字符串

加载打包在 App 资源目录里的本地网页时，使用 `loadFileURL(url, { allowingReadAccessToURL })` 指定可读取的目录：

```js
const webDir = 'file://' + application.fileSystem.assets + '/web/';
web.loadFileURL(webDir + 'index.html', { allowingReadAccessToURL: webDir });
```

也可以直接加载 HTML 字符串：

```js
web.loadHTMLString('<!doctype html><h1>Hello</h1>', { baseURL: webDir });
```

## 后退、前进与刷新

```js
if (web.canGoBack) web.goBack();
if (web.canGoForward) web.goForward();
web.reload();
web.stopLoading();
```

## 拦截跳转

[`beforenavigate`](../api/wk-web-view.md#事件) 是同步可取消事件。调 `event.preventDefault()` 会让 WebKit 取消这次主文档导航：

```js
web.addEventListener('beforenavigate', (event) => {
  if (!event.url.startsWith('https://my.app/')) {
    event.preventDefault();
  }
});
```

网页调 `window.open()` 或点击 `target="_blank"` 链接时，会触发 [`createwebview`](../api/wk-web-view.md#事件)，事件对象同样是 [`WKNavigationActionEvent`](../api/wk-navigation-action-event.md)，可以从 `event.url` 拿到目标地址并在当前 `WKWebView` 或新页面中打开。

## 在网页里执行 JavaScript

```js
const title = await web.evaluateJavaScript('document.title');
console.log(title);
```

## 处理渲染进程被系统终止

网页独立运行在系统 WebContent 进程里，后台内存紧张时系统可能终止该进程并派发 `terminate` 事件：

```js
web.addEventListener('terminate', () => {
  web.reload();
});
```
