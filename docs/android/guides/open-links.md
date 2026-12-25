# 处理打开 App 的链接

这一篇讲用户点了一条指向本 App 的链接时，怎么接到这条链接并跳到对应的界面。用到 [`application`](../api/application.md) 上的 [`openurl`](../api/application/openurl-event.md) 事件，事件对象是 [`OpenURLEvent`](../api/open-url-event.md)。

能打开本 App 的链接是自定义协议的地址：`myapp://orders/42` 这样，`myapp` 是 App 自己声明的协议名。

## 推荐的做法

- **监听器在 `main.js` 的顶层注册，注册在 `application` 上。** 链接到达时 `application` 上没有监听器，这条链接就丢了，事件不会补发。注册在页面上的 `openurl` 永远不会派发。
- **在 `activitycreate` 的回调里同步把界面建好，在 `openurl` 的回调里只做跳转。** 链接带着 App 打开一个新页面时，`openurl` 一定排在这个页面的 `activitycreate` 之后，回调执行时界面已经在了。于是「App 被链接打开」和「App 开着时又收到一条链接」用的是同一段代码。
- **用 `e.activity` 找到要跳转的界面。** 它是收到这条链接的页面。
- **地址是外部输入，不能直接相信。** 任何 App 都可以拼出一条 `myapp://` 开头的地址来打开本 App，运行时不检查地址的内容，原样交给 JS。按地址跳到某一页没有问题；转账、改设置、登录这类操作不能只凭地址里的参数就执行，要让用户在界面上确认。

## 第一个链接

先在项目的 `nacre.config.json` 里声明协议名：

```json
{ "urlSchemes": ["myapp"] }
```

协议名只能用小写字母开头，后面跟小写字母、数字、`+`、`-`、`.`，不带 `://`。`http`、`https` 这类不是自定义协议的名字不能声明。写错时生成工程的命令报错停下，比如写了大写字母：

```
nacre: urlSchemes: "MyApp" must be lowercase: Android matches schemes case-sensitively and expects them in lowercase
```

改了 `urlSchemes` 之后重新生成工程、重新装到手机上，见[配置 App](project-config.md)。

然后在 `main.js` 的顶层监听 `openurl`。`e.url` 是一个字符串，用 [`URL`](../api/url.md) 拆开：

```js
application.addEventListener('openurl', (e) => {
  const url = new URL(e.url);
  console.log('被打开', url.protocol, url.hostname, url.pathname, url.searchParams.get('ref'));
});
```

**效果**：App 被 `myapp://orders/42?ref=mail` 打开时，控制台输出 `被打开 myapp: orders /42 mail`。

在电脑上不需要另一个 App 就能试，用 adb 让手机打开这条地址：

```bash
adb shell am start -a android.intent.action.VIEW -d 'myapp://orders/42?ref=mail'
```

### 什么时候收到

| App 当时的情况 | 发生什么 |
| --- | --- |
| 有页面 | 链接交给已经在的那个页面，不新建页面。App 在前台时，页面上依次派发 `pause`、`resume`，`application` 上的 `openurl` 在两者之间 |
| 进程在，但一个页面都没有（最后一个页面被关掉了） | 系统新建一个页面。先派发 `activitycreate`，接着是 `openurl`，再是这个页面的 `start`、`resume` |
| 进程不在 | 系统先启动进程、执行 `main.js`，再像上一行那样新建页面、派发 `openurl` |

每条链接只派发一次 `openurl`。

不派发 `openurl` 的情况：

- 用户从桌面或者最近任务回到 App，没有带链接。
- 系统把页面重建出来，比如进程被系统结束之后从最近任务回来：页面带着的还是最初那条链接，不算这一次被打开。
- 从 Android 17 起，App 在前台时被更新，系统用最初打开它的那条链接把页面重新拉起来：这一次不派发。

## 按链接跳到某一页

在回调里用 `e.activity` 找到那个页面的界面。下面的例子把每个页面的根视图记在一个 `WeakMap` 里，收到 `myapp://orders/…` 时在上面盖一层订单页：

```js
/** @type {WeakMap<Activity, FrameLayout>} */
const roots = new WeakMap();

application.addEventListener('activitycreate', (e) => {
  const root = new FrameLayout();
  const home = new TextView();
  home.text = '首页';
  home.paddingTop = 80;
  home.paddingStart = 24;
  root.addView(home);
  e.activity.contentView = root;
  roots.set(e.activity, root);
});

application.addEventListener('openurl', (e) => {
  const root = roots.get(e.activity);
  if (root === undefined) return;
  const url = new URL(e.url);
  if (url.hostname !== 'orders') return;   // 不认识的地址不处理
  const page = new TextView();
  page.text = '订单 ' + url.pathname.slice(1);
  page.paddingTop = 80;
  page.paddingStart = 24;
  page.background = new ColorDrawable('#ffffff');
  page.layout = { width: 'matchParent', height: 'matchParent' };
  root.addView(page);
  e.activity.handlesBack = true;
});
```

**效果**

- 打开 `myapp://orders/42` 时，首页上面盖上一层，显示「订单 42」。App 没有页面时被这条链接打开，先建出首页，随即盖上订单页。
- 打开 `myapp://settings` 时什么都不发生。

`handlesBack = true` 让用户按返回时由 JS 处理，退回首页的写法见[处理返回键和返回手势](back.md)。

`WeakMap` 以页面为键：页面销毁之后，这一项不会让页面留在内存里。

## 在测试里模拟一次打开

自己构造一个 [`OpenURLEvent`](../api/open-url-event.md)，派发到 `application` 上。`activity` 必须给：

```js
application.addEventListener('activitycreate', (e) => {
  application.dispatchEvent(new OpenURLEvent('openurl', {
    url: 'myapp://orders/42',
    activity: e.activity,
  }));
});
```

**效果**：`openurl` 的监听器被调用一次，`e.url` 是 `'myapp://orders/42'`，`e.activity` 是这个页面。系统那边什么都不发生。不给 `activity`、或者给的不是页面时，构造抛 `TypeError`，见 [`OpenURLEvent()`](../api/open-url-event/constructor.md)。

## 从 App 里打开别的链接

反过来，让系统打开一条链接（在浏览器里打开网页、打开别的 App）用 [`application.openURL()`](../api/application/openurl.md)：

```js
const opened = await application.openURL('https://example.com');
console.log(opened);
```

**结果**：手机上有浏览器时，浏览器打开这个网页，控制台输出 `true`；本 App 的页面依次收到 `pause`、`stop`。没有 App 能打开这条地址时（比如一个没有任何 App 声明的协议），兑现为 `false`，不拒绝。没有页面时也能调用。

## 参见

- [`openurl`](../api/application/openurl-event.md)、[`OpenURLEvent`](../api/open-url-event.md)
- [`openURL()`](../api/application/openurl.md)：往外打开链接
- [配置 App](project-config.md)：`nacre.config.json` 里的 `urlSchemes`
- [`URL`](../api/url.md)：拆开地址
- [处理页面和它的生命周期](activities.md)：`activitycreate` 和页面的事件
- [处理返回键和返回手势](back.md)
