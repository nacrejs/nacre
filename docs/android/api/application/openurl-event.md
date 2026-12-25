---
type: reference
native: "androidx.activity.ComponentActivity#addOnNewIntentListener"
---

# `Application`：`openurl` 事件

**`openurl`** 事件在一条链接打开了本 App 时派发。

## 语法

```
application.addEventListener('openurl', (event) => { })
```

## 事件对象

[`OpenURLEvent`](../open-url-event.md)：

| 字段 | 类型 | 含义 |
| --- | --- | --- |
| [`url`](../open-url-event/url.md) | 字符串 | 系统给的完整地址，原样 |
| [`activity`](../open-url-event/activity.md) | [`Activity`](../activity.md) | 收到这条链接的页面 |

`target` 是 `application`。`cancelable` 是 `false`。

## 什么时候派发

能打开本 App 的链接是自定义协议的地址，比如 `myapp://orders/42`。协议名（`myapp`）在项目 `nacre.config.json` 的 `urlSchemes` 里声明，见[配置 App](../../guides/project-config.md)。

| App 当时的情况 | 派发的顺序 |
| --- | --- |
| 有页面 | 链接交给已经在的页面，不新建页面。App 在前台时，页面上依次派发 `pause`、`resume`，`openurl` 在两者之间 |
| 进程在，一个页面都没有 | 系统新建一个页面：先派发 [`activitycreate`](activitycreate-event.md)，接着是 `openurl`，再是新页面的 `start`、`resume` |
| 进程不在 | 系统先启动进程、执行 `main.js`，再像上一行那样新建页面、派发 `openurl` |

前两行在 Pixel 6（Android 17）上验证过。

- 每条链接只派发一次。
- 回调在事情发生之后稍晚一点执行，`activitycreate` 的回调里注册的监听器也收得到新页面带来的链接。
- **链接到达时 `application` 上没有监听器，这条链接就丢了**，事件不会补发。所以监听器在 `main.js` 顶层，或者最晚在 `activitycreate` 的回调里注册。
- 用户从桌面回到 App、没有带链接时，不派发。
- 系统把页面重建出来时（比如进程被结束之后从最近任务回来），页面带着的还是最初那条链接，不算这一次被打开，不派发。
- 从 Android 17 起，App 在前台时被更新，系统用最初打开它的那条链接把页面重新拉起来，这一次不派发。在 Pixel 6（Android 17）上用 adb 重装验证过。
- 在页面上监听 `openurl` 不报错，但它是一个自定义事件，永远不会派发。只在 `application` 上监听。

> **注意**：地址是外部输入。任何 App 都可以拼出一条 `myapp://` 开头的地址来打开本 App，运行时不检查地址的内容。转账、改设置、登录这类操作不能只凭地址里的参数就执行，见指南[处理打开 App 的链接](../../guides/open-links.md)。

## 示例

```js
application.addEventListener('openurl', (e) => {
  const url = new URL(e.url);
  console.log('被打开', url.protocol, url.hostname, url.pathname, url.searchParams.get('ref'));
});
```

**效果**：App 被 `myapp://orders/42?ref=mail` 打开时，控制台输出 `被打开 myapp: orders /42 mail`。

不需要另一个 App 也能试。包名是 `com.example.shop` 的 App，在电脑上执行：

```bash
adb shell am start -n com.example.shop/nacre.app.MainActivity -a android.intent.action.VIEW -d 'myapp://orders/42?ref=mail'
```

## 对应的 Android API

| Java | JS |
| --- | --- |
| 页面建好时 `getIntent().getData()` | `openurl`，在 `activitycreate` 之后派发 |
| `onNewIntent(intent)` 里的 `intent.getData()` | `openurl` |
| 清单里 `ACTION_VIEW` 的 `<intent-filter>` 和 `<data android:scheme>` | `nacre.config.json` 的 `urlSchemes` |
| `intent.getData().toString()` | `e.url` |

## 参见

- [处理打开 App 的链接](../../guides/open-links.md)
- [`OpenURLEvent`](../open-url-event.md)
- [`openURL()`](openurl.md)：反过来，从本 App 打开一个网址
- [`URL`](../url.md)：拆开地址
