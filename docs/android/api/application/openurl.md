---
type: reference
native: "android.content.Context#startActivity"
---

# `Application`：`openURL()` 方法

**`openURL()`** 方法把一个网址交给系统，由能处理它的 App 打开，比如 `https://` 的网址由浏览器打开。

## 语法

```
openURL(url)
```

### 参数

**`url`**

字符串，要打开的网址。不是字符串的值按 `String()` 转换，`null` 和 `undefined` 得到空字符串。

### 返回值

`Promise<boolean>`：

- 系统找到了能打开它的 App，兑现为 `true`。
- 没有 App 能打开它，或者系统不让打开，兑现为 `false`。比如协议没有任何 App 声明过，或者网址是空字符串。
- 不会因为打不开而拒绝。

### 异常

**`TypeError`**

- 一个参数都没传：`Failed to execute 'openURL' on 'Application': 1 argument required, but only 0 present.`

## 说明

- 打开的 App 放在它自己的任务里，不叠在本 App 的页面上面。用户切回本 App 时，回到的还是原来的页面，页面依次收到 `start`、`resume`。
- 打开的 App 盖住本 App 时，本 App 的页面依次收到 `pause`、`stop`。
- 一个页面都没有时也能调用。
- App 在后台时调用，系统可能不让打开，这时兑现的也是 `true`。

## 示例

```js
const opened = await application.openURL('https://example.com');
console.log(opened);
```

**结果**：浏览器打开 `https://example.com`，控制台输出 `true`。在 Pixel 6（Android 17）上，本 App 的页面随后收到 `pause`、`stop`，`application` 上收到 `trimmemory`，`level` 是 `'uiHidden'`。

```js
const opened = await application.openURL('myapp-not-installed://home');
if (!opened) console.log('没有 App 能打开');
```

**结果**：手机上没有 App 声明 `myapp-not-installed` 这个协议时，控制台输出 `没有 App 能打开`。

## 对应的 Android API

`Context.startActivity(new Intent(Intent.ACTION_VIEW, Uri.parse(url)))`，带 `Intent.FLAG_ACTIVITY_NEW_TASK`。Java 在没有 App 能处理时抛 `ActivityNotFoundException`，不让打开时抛 `SecurityException`；这两种在 JS 里都兑现为 `false`。

## 参见

- [`openurl`](openurl-event.md)：反过来，别的 App 或一条链接打开本 App
- [`Activity`](../activity.md)：`pause`、`stop`、`start`、`resume` 事件
