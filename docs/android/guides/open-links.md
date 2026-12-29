# 处理打开 App 的链接

这一篇讲用户点了一条指向本 App 的链接时，怎么接到这条链接并跳到对应的界面。用到 [`application`](../api/application.md) 上的 `openurl` 事件，事件对象是 [`OpenURLEvent`](../api/open-url-event.md)。

能打开本 App 的链接是自定义协议的地址：`myapp://orders/42` 这样，`myapp` 是 App 自己声明的协议名。

## 推荐的做法

- **监听器在 `main.js` 的顶层注册，注册在 `application` 上。** 链接到达时 `application` 上没有监听器，这条链接就丢了，事件不会补发。注册在页面上的 `openurl` 永远不会派发。
- **在 `activitycreate` 的回调里同步把界面建好，在 `openurl` 的回调里只做跳转。** 链接带着 App 打开一个新页面时，`openurl` 一定排在这个页面的 `activitycreate` 之后，回调执行时界面已经在了。
- **用 `e.activity` 找到要跳转的界面。** 它是收到这条链接的页面。
- **地址是外部输入，不能直接相信。** 任何 App 都可以拼出一条 `myapp://` 开头的地址来打开本 App，运行时不检查地址的内容，原样交给 JS。转账、改设置、登录这类敏感操作不能只凭地址参数就执行，要让用户在界面上确认。

## 第一个链接

先在项目的 `nacre.config.json` 里声明协议名：

```json
{ "urlSchemes": ["myapp"] }
```

协议名只能用小写字母开头，后面跟小写字母、数字、`+`、`-`、`.`，不带 `://`。`http`、`https` 这类不是自定义协议的名字不能声明。写错时生成工程的命令会报错停止。改了 `urlSchemes` 之后重新生成工程并装到手机上，见[配置 App](project-config.md)。

然后在 `main.js` 的顶层监听 `openurl`。`e.url` 是一个字符串，用 [`URL`](../api/url.md) 拆开：

```js
application.addEventListener('openurl', (e) => {
  const url = new URL(e.url);
  console.log('被打开', url.protocol, url.hostname, url.pathname, url.searchParams.get('ref'));
});
```

**效果**：App 被 `myapp://orders/42?ref=mail` 打开时，控制台输出 `被打开 myapp: orders /42 mail`。

在电脑上可以用 adb 让手机打开这条地址来测试：

```bash
adb shell am start -a android.intent.action.VIEW -d 'myapp://orders/42?ref=mail'
```

### 什么时候收到

| App 当时的情况 | 发生什么 |
| --- | --- |
| 有页面 | 链接交给已经在的那个页面，不新建页面 |
| 进程在，但一个页面都没有 | 系统新建一个页面，先派发 `activitycreate`，接着是 `openurl`，再是 `start`、`resume` |
| 进程不在 | 系统先启动进程、执行 `main.js`，再新建页面并派发 `activitycreate` 与 `openurl` |

每条链接只派发一次 `openurl`。用户从桌面或最近任务不带链接切回 App、或系统重建被回收进程时的历史 Intent 不会重复触发。

## 按链接跳到某一页

在回调里用 `e.activity` 找到那个页面的根视图。下面的例子把每个页面的根视图记在一个 `WeakMap` 里，收到 `myapp://orders/…` 时在上面盖一层订单页：

```js
/** @type {WeakMap<Activity, FrameLayout>} */
const roots = new WeakMap();

application.addEventListener('activitycreate', (e) => {
  const activity = e.activity;
  const dp = (n) => Math.round(n * activity.density);
  const root = new FrameLayout(activity);
  const home = new TextView(activity);
  home.text = '首页';
  home.setPadding(dp(24), dp(80), dp(24), 0);
  root.addView(home);
  activity.setContentView(root);
  roots.set(activity, root);
});

application.addEventListener('openurl', (e) => {
  const root = roots.get(e.activity);
  if (root === undefined) return;
  const url = new URL(e.url);
  if (url.hostname !== 'orders') return;   // 不认识的地址不处理

  const dp = (n) => Math.round(n * e.activity.density);
  const page = new TextView(e.activity);
  page.text = '订单 ' + url.pathname.slice(1);
  page.setPadding(dp(24), dp(80), dp(24), 0);
  page.background = new ColorDrawable(Color.WHITE);
  root.addView(page, new FrameLayoutParams(LayoutParams.MATCH_PARENT, LayoutParams.MATCH_PARENT));
  e.activity.handlesBack = true;
});
```

**效果**

- 打开 `myapp://orders/42` 时，首页上面盖上一层，显示「订单 42」。App 没有页面时被这条链接打开，先建出首页，随即盖上订单页。
- 打开 `myapp://settings` 时什么都不发生。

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

**效果**：`openurl` 的监听器被调用一次，`e.url` 是 `'myapp://orders/42'`，`e.activity` 是这个页面。系统那边什么都不发生。不给 `activity` 或给的不是 `Activity` 时，构造抛 `TypeError`。

## 从 App 里打开别的链接

反过来，让系统打开一条链接（在浏览器里打开网页、打开别的 App）用 [`application.openURL()`](../api/application.md#实例方法)：

```js
const opened = await application.openURL('https://example.com');
console.log(opened);
```

**结果**：手机上有能处理的 App（如浏览器）时打开它并兑现为 `true`；没有任何 App 能处理该协议或无法打开时兑现为 `false`，不拒绝。没有页面时也能调用。

## 参见

- [`Application`](../api/application.md)：`openurl` 与 `openURL()`
- [`OpenURLEvent`](../api/open-url-event.md)
- [配置 App](project-config.md)：`nacre.config.json` 里的 `urlSchemes`
- [`URL`](../api/url.md)：拆开地址
- [处理页面和它的生命周期](activities.md)
- [处理返回键和返回手势](back.md)
