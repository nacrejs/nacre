---
type: reference
native: "android.webkit.WebViewClient#onRenderProcessGone"
---

# `WebContents`：`render-process-gone` 事件

**`render-process-gone`** 事件在显示网页的进程没了时派发：进程崩溃了，或者被系统结束来回收内存。

## 语法

```
contents.addEventListener('render-process-gone', (event) => {})
```

## 事件对象

[`WebContentsRenderProcessGoneEvent`](../web-contents-render-process-gone-event.md)，除 `type`、`target` 以外带一个字段：

| 字段 | 类型 | 含义 |
| --- | --- | --- |
| [`reason`](../web-contents-render-process-gone-event/reason.md) | 字符串 | `'crashed'`：崩溃了；`'killed'`：被系统结束 |

不能取消。

## 什么时候派发

网页在一个单独的进程里运行，这个进程没了时派发。App 照常运行，不跟着退出。派发之后：

- [`isCrashed()`](iscrashed.md) 是 `true`。
- 这张网页不能再用：加载、执行脚本、`reload()` 这类动作当场抛 `InvalidStateError`，见[网页的进程没了](../web-contents.md#网页的进程没了)。
- 还没完成的 `loadURL()`、`executeJavaScript()` 以 `AbortError` 拒绝。

## 示例

```js
/** @param {WebView} web @param {string} url */
function keepAlive(web, url) {
  web.webContents.addEventListener('render-process-gone', () => {
    const parent = web.parent;
    if (!(parent instanceof ViewGroup)) return;
    const index = parent.children.indexOf(web);
    parent.removeView(web);

    const fresh = new WebView();
    fresh.layout = web.layout;
    parent.addView(fresh, { index });
    fresh.webContents.loadURL(url).catch(() => {});
    keepAlive(fresh, url);
  });
}
```

**效果**：网页的进程没了时，用一个新的 `WebView` 换掉原来的，放在同一个位置，重新加载同一个地址。网页里原来的状态（填到一半的表单、脚本里的变量）不会恢复。

## 对应的 Android API

`WebViewClient.onRenderProcessGone(WebView, RenderProcessGoneDetail)`。运行时返回 `true`，所以系统不会把 App 一起结束。`reason` 来自 `detail.didCrash()`。事件名照 Electron 的 `render-process-gone`。

## 参见

- [`WebContentsRenderProcessGoneEvent`](../web-contents-render-process-gone-event.md)
- [网页的进程没了之后恢复](../../guides/web-pages.md#网页的进程没了之后恢复)
