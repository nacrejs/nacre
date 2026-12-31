# 显示网页

这一篇讲怎么用原生 [`WebView`](../api/web-view.md) 和 [`WebSettings`](../api/web-settings.md) 在 App 里显示网页：创建并挂载 `WebView`、开启脚本与 DOM 存储、加载 URL 或 HTML 字符串、监听加载事件、拦截跳转、后退前进，以及执行网页内的 JavaScript。

网页与 App 怎么通过 `WebMessage` 通道互发消息，见[让网页和 App 互发消息](web-page-messaging.md)。登录状态与 cookie 管理，见[管理网页的登录状态](web-login.md)。

## 推荐的做法

- **用 `new WebView(activity)` 创建并通过 `activity.setContentView(...)` 或容器挂载。** 在 `activitydestroy` 或不再使用时调用 `web.destroy()` 释放底层 WebView 资源。放在需要占满剩余空间的布局（如竖直 `LinearLayout`）中时，请给它设置明确的宽高或 `LinearLayoutParams(LayoutParams.MATCH_PARENT, 0, 1)`；如果使用 `WRAP_CONTENT` 高度，原生 `WebView` 在网页排版后不会自动重测，需在 `pagefinished` 后手动调用 `web.requestLayout()`；做透明网页时可调用 `web.setBackgroundColor(0)`。
- **按需要显式打开 `WebSettings`。** JavaScript（`javaScriptEnabled`）和 `localStorage`（`domStorageEnabled`）默认关闭，需要时在 `web.settings` 上打开。要在文档脚本执行前注入初始化代码，见 [`WebViewCompat`](../api/web-view-compat.md)。
- **用 `overrideurlloading` 拦截跳转。** 需要阻止打开外链或自定义协议时，在同步派发的 `overrideurlloading` 事件里调用 `event.preventDefault()`。
- **把从网页回传的数据视为不可信输入。** 无论是 `overrideurlloading` 的地址还是 `evaluateJavascript()` 的回调结果，使用前都要做校验。

## 第一张网页

```js
application.addEventListener('activitycreate', (e) => {
  const act = e.activity;
  const web = new WebView(act);
  web.layoutParams = new LayoutParams(-1, -1);
  act.setContentView(web);

  web.settings.javaScriptEnabled = true;
  web.settings.domStorageEnabled = true;

  web.addEventListener('pagestarted', (ev) => {
    console.log('开始加载', ev.url);
  });
  web.addEventListener('pagefinished', (ev) => {
    console.log('加载完成', ev.url, web.title);
  });
  web.addEventListener('receivederror', (ev) => {
    console.log('加载出错', ev.errorCode, ev.description, ev.request.url);
  });

  web.loadUrl('https://example.com/');
});
```

## 加载本地或动态 HTML

加载静态 HTML 字符串时，可以用 `loadData()` 或带基准地址的 `loadDataWithBaseURL()`：

```js
web.loadData('<!doctype html><h1>Hello</h1>', 'text/html', 'utf-8');

web.loadDataWithBaseURL(
  'https://my.app/',
  '<!doctype html><h1>With Base URL</h1>',
  'text/html',
  'utf-8',
  'https://my.app/local',
);
```

## 历史记录与后退前进

```js
if (web.canGoBack()) web.goBack();
if (web.canGoForward()) web.goForward();
web.reload();
web.stopLoading();

const list = web.copyBackForwardList();
console.log('当前下标:', list.currentIndex, '总条数:', list.size, '标题:', list.currentItem?.title);
```

## 拦截跳转与处理 HTTP 错误

[`overrideurlloading`](../api/web-view.md#事件) 是同步可取消事件，调 `event.preventDefault()` 会阻止 WebView 继续导航；[`receivedhttperror`](../api/web-view.md#事件) 则在服务器返回 `>= 400` 状态码时派发：

```js
web.addEventListener('overrideurlloading', (event) => {
  if (!event.url.startsWith('https://my.app/')) {
    event.preventDefault();
  }
});

web.addEventListener('receivedhttperror', (event) => {
  console.log('HTTP 错误', event.statusCode, event.request.url);
});
```

## 在网页里执行 JavaScript

`evaluateJavascript(script, callback?)` 异步执行脚本，把 JSON 编码的结果字符串传给回调：

```js
web.evaluateJavascript('document.title', (jsonResult) => {
  console.log('网页标题:', JSON.parse(jsonResult));
});
```

## 处理渲染进程退出

后台内存紧张或渲染崩溃时会同步派发 `renderprocessgone`，调用 `event.preventDefault()` 表示 App 已处理（否则系统会终止整个宿主进程）：

```js
web.addEventListener('renderprocessgone', (event) => {
  event.preventDefault();
  console.log('renderer gone, didCrash =', event.didCrash);
  web.destroy();
});
```
