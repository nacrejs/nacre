# 管理网页的登录状态

这一篇讲 App 怎么管 [`WebView`](../api/web-view.md) 里网页的登录状态：在打开网页之前写好登录 cookie、读网页自己登录之后得到的 cookie、退出登录时清数据、多个账号分开存。用到的是 [`Session`](../api/session.md) 和它的 [`cookies`](../api/session/cookies.md)。

## 推荐的做法

- **登录状态在打开网页之前写进去。** App 自己完成登录后，先用 [`cookies.set()`](../api/session/cookies-set.md) 把令牌写成一条 cookie，再加载网页。网页的第一个请求就带着它，不会先显示一次未登录的页面。写的时候加上 `httpOnly: true`，网页里的脚本就读不到这个令牌。
- **写 cookie 时给 `expirationDate`。** 不给就是没有过期时间的 cookie；要它在 App 重启之后还在，给一个过期时间。
- **退出登录时把整个分区清掉，再重新加载还开着的网页。** 只删登录用的那一条 cookie 不够：网页可能在 `localStorage` 里存了用户的数据。
- **同时登录多个账号时，每个账号用一个 `persist:` 分区。** 分区名里带上账号的标识，比如 `'persist:user-42'`。各账号的 cookie 互不相干，退出其中一个账号只清它自己的分区。
- **读 cookie 时总是给 `url`。** 系统按地址读 cookie：读的是发往这个地址的请求会带上的那些。

## 打开网页之前写好登录状态

从空白 App 开始：先写一条 cookie，再打开网页，网页的请求就带着它。

```js
application.addEventListener('activitycreate', async (e) => {
  const web = new WebView();
  e.activity.contentView = web;

  // 1. 打开网页之前，先把登录状态写成一条 cookie
  const cookies = session.defaultSession.cookies;
  await cookies.set({
    url: 'https://my.app/',
    name: 'token',
    value: 'abc123',
    secure: true,
    httpOnly: true,
    expirationDate: Math.floor(Date.now() / 1000) + 7 * 24 * 3600,
  });

  // 2. 再加载网页。它的第一个请求就带着这条 cookie
  await web.webContents.loadURL('https://my.app/');

  // 3. 读这个站点现在有哪些 cookie
  const list = await cookies.get({ url: 'https://my.app/' });
  console.log(list.map((c) => c.name + '=' + c.value).join('; '));
});
```

**效果**

- 屏幕上显示 `https://my.app/` 的网页，加载它的请求带着 `token=abc123`。
- 控制台输出 `token=abc123`，如果服务器也写了 cookie，它们跟在后面。
- 这条 cookie 设了 `httpOnly`，网页里的脚本读 `document.cookie` 看不到它；没设 `httpOnly` 的 cookie 网页读得到。
- 设了过期时间（7 天后），App 重启之后它还在。

下面的例子各自独立，不沿用这里的变量。

## 读网页登录之后的 cookie

网页自己登录之后，服务器写的、网页的脚本写的 cookie，App 这边都读得到，包括 `httpOnly` 的。

```js
const found = await session.defaultSession.cookies.get({
  url: 'https://my.app/',
  name: 'sid',
});
const sid = found[0];
if (sid !== undefined) console.log('网页已经登录', sid.value);
```

**效果**

- 网页登录过的话，控制台输出那条 cookie 的值。
- 没有这条 cookie 时 `found` 是空数组，不报错。
- 读到的值来自网页和服务器，当作不可信的输入处理。

cookie 变了不会通知 App。要在网页登录之后马上知道，就在网页换页时读一次：

```js
/** @param {WebContents} contents */
function watchLogin(contents) {
  contents.addEventListener('did-navigate', async () => {
    const found = await contents.session.cookies.get({ url: 'https://my.app/', name: 'sid' });
    console.log(found.length > 0 ? '已登录' : '未登录');
  });
}
```

**效果**：网页每换一个文档（比如登录表单提交之后跳到首页），控制台输出现在是不是登录状态。

## 退出登录

清掉网页所在的整个分区，再重新加载它：

```js
/** @param {WebContents} contents */
async function logout(contents) {
  await contents.session.clearStorageData();
  contents.reload();
}
```

**效果**

- 这张网页所在分区的数据全部清掉：cookie、缓存，和 `localStorage`、IndexedDB 这些网页存的数据。Promise 兑现时已经清完，开着的网页里读 `localStorage` 当场就读不到。
- 网页重新加载，这一次的请求不带 cookie。重新加载之后显示什么取决于网站。

清完之后，已经显示在屏幕上的内容不会自己消失，所以要重新加载或者销毁那张网页。

只清 cookie、留着网页存的数据：

```js
await session.defaultSession.clearStorageData({ storages: ['cookies'] });
```

**效果**：这个分区的 cookie 全没了，`localStorage` 还在。

只清某一个站点的 cookie：

```js
await session.defaultSession.clearStorageData({ origin: 'https://shop.my.app', storages: ['cookies'] });
```

**效果**

- 发往 `shop.my.app` 的请求会带上的 cookie 清掉了，包括写在上一级域名上的（`domain` 是 `.my.app` 的）。别的站点的不动。
- 只看主机名，协议和端口不起作用：`https://` 和 `http://` 下的都清。

只删一条 cookie：

```js
await session.defaultSession.cookies.remove('https://my.app/', 'token');
```

**效果**：这个地址下名字是 `token` 的 cookie 没了。本来就没有这条时什么都不发生，不报错。

清数据的每种写法清的范围见 [`clearStorageData()`](../api/session/clearstoragedata.md)。

## 多个账号分开存

[`session.fromPartition()`](../api/session/frompartition.md) 的参数和 `WebView` 的 `webPreferences.partition` 是同一种写法，名字相同就是同一份数据。

```js
const work = session.fromPartition('persist:work');
await work.cookies.set({ url: 'https://my.app/', name: 'token', value: 'work-token' });

const workWeb = new WebView({ webPreferences: { partition: 'persist:work' } });
console.log(workWeb.webContents.session === work);

const elsewhere = await session.defaultSession.cookies.get({ url: 'https://my.app/', name: 'token' });
console.log(elsewhere.some((c) => c.value === 'work-token'));
```

**效果**

- 先输出 `true`：同一个分区永远是同一个 `Session` 对象。
- 再输出 `false`：默认分区里没有 `work` 分区的 cookie。默认分区和别的分区里的网页也看不到它。
- 放进页面加载 `https://my.app/` 后，这张网页的请求带着 `work-token`。
- 退出这个账号时只清 `work` 这个分区，别的账号不受影响。

分区名必须以 `persist:` 开头，不带的抛 `NotSupportedError`。用名字的分区要手机上的 Android System WebView 支持多个分区，见[手机上的 WebView 版本](../api/session.md#手机上的-webview-版本)。

## 网页的 cookie 和 `fetch` 的不通

分区里的 cookie 只属于网页。[`fetch`](../api/fetch.md) 发请求时不带这里的 cookie，服务器在 `fetch` 的回应里写的 cookie 也不会存进来。App 自己用 `fetch` 调接口时，令牌要自己放进请求头：

```js
const token = 'abc123';
const response = await fetch('https://my.app/api/me', {
  headers: { Authorization: 'Bearer ' + token },
});
console.log(response.status);
```

**效果**：请求带着 `Authorization` 头，控制台输出服务器回的状态码。

## 参见

- [`Session`](../api/session.md)：分区、清数据、手机上的 WebView 版本
- [`cookies`](../api/session/cookies.md)：读、写、删 cookie，一条 cookie 的字段
- [`WebView`](../api/web-view.md)：建网页时用 `partition` 指定分区
- [显示网页](web-pages.md)
