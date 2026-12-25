---
type: reference
native: "android.webkit.WebViewClient#shouldOverrideUrlLoading"
---

# `WebContents`：`will-navigate` 事件

**`will-navigate`** 事件在网页自己要跳到别的地址、还没开始跳时派发。在监听器里调 `preventDefault()`，这次跳转就不发生。

## 语法

```
contents.addEventListener('will-navigate', (event) => {})
```

## 事件对象

[`WebContentsWillNavigateEvent`](../web-contents-will-navigate-event.md)，除 `type`、`target` 以外带三个字段：

| 字段 | 类型 | 含义 |
| --- | --- | --- |
| [`url`](../web-contents-will-navigate-event/url.md) | 字符串 | 要去的地址 |
| [`hasGesture`](../web-contents-will-navigate-event/hasgesture.md) | 布尔 | 这次跳转是不是用户点了一下引起的 |
| [`isMainFrame`](../web-contents-will-navigate-event/ismainframe.md) | 布尔 | 总是 `true`。`<iframe>` 里的跳转不派发这个事件 |

**可以取消**：`cancelable` 是 `true`。调 `preventDefault()` 之后网页留在原地，不派发任何加载事件，`isLoading()` 还是 `false`。监听器里抛了异常，按没拦算，跳转照常发生。

事件在系统问「要不要跳」的那一刻派发，放不放行在监听器**返回的那一刻**就定了。`await` 之后再调 `preventDefault()` 没有效果。需要异步判断时，先拦住，查完再自己调 [`loadURL()`](loadurl.md)，见[要先查一下再决定放不放行](../../guides/web-pages.md#要先查一下再决定放不放行)。

## 什么时候派发

只有**网页自己发起的、主文档的**跳转才派发。

| 情况 | 派发吗 |
| --- | --- |
| 用户点链接 | 是 |
| 网页的脚本改 `location` | 是 |
| 提交表单（`GET`），`url` 带着表单的值 | 是 |
| 网页的脚本调 `location.reload()`，`url` 是现在的地址 | 是 |
| `tel:` 链接、自定义协议（比如 `myapp://`）的链接，`url` 原样给 | 是 |
| 网页的脚本调 `history.back()` / `forward()` | 否 |
| App 调 `loadURL()`、`loadFile()`、`reload()`、`navigationHistory.goBack()` / `goForward()` / `goToOffset()` / `goToIndex()` | 否 |
| 只改 `#` 后面的部分 | 否 |
| `<iframe>` 里的跳转 | 否 |
| 服务器重定向（301、302） | 否。只为重定向之前的那个地址派发一次 |

`url` 是网页给的，属于不可信的输入，按它做事之前先检查。

## 示例

### 只允许跳到自己的域名

```js
/** @param {WebContents} contents */
function stayOnSite(contents) {
  contents.addEventListener('will-navigate', (e) => {
    if (!e.url.startsWith('https://my.app/')) {
      e.preventDefault();
      console.log('拦住了', e.url);
    }
  });
}
```

**效果**

- 网页要跳到 `https://other.site/`：控制台输出 `拦住了 https://other.site/`，网页留在原地，一个加载事件都不派发。
- 跳到 `https://my.app/` 下面的地址：照常跳转。

### 处理电话链接

```js
/** @param {WebContents} contents */
function handleTel(contents) {
  contents.addEventListener('will-navigate', (e) => {
    if (e.url.startsWith('tel:')) {
      e.preventDefault();
      application.openURL(e.url);
    }
  });
}
```

**效果**：点 `tel:10086` 的链接，`e.url` 是 `tel:10086`，网页留在原地，不派发 `did-fail-load`。地址交给系统，系统打开拨号应用。

## 对应的 Android API

`WebViewClient.shouldOverrideUrlLoading(WebView, WebResourceRequest)`：返回 `true` 对应 `e.preventDefault()`。`e.url` 是 `request.getUrl()`，`e.hasGesture` 是 `request.hasGesture()`。事件名照 Electron 的 `will-navigate`。

## 参见

- [`WebContentsWillNavigateEvent`](../web-contents-will-navigate-event.md)
- [只允许网页跳到自己的域名](../../guides/web-pages.md#只允许网页跳到自己的域名)
- [处理电话和自定义协议的链接](../../guides/web-pages.md#处理电话和自定义协议的链接)
