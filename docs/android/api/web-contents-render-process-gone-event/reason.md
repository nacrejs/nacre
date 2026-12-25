---
type: reference
native: "android.webkit.RenderProcessGoneDetail#didCrash"
---

# `WebContentsRenderProcessGoneEvent`：`reason` 属性

**`reason`** 属性说明显示网页的进程为什么没了。

## 值

字符串，下面两个之一：

| 值 | 含义 |
| --- | --- |
| `'crashed'` | 进程崩溃了 |
| `'killed'` | 系统为了收回内存结束了它 |

- 只读。给它赋值抛 `TypeError`。
- 不管是哪一种，这张网页都不能再用，要继续显示就新建一个 `WebView`。
- 用 [`new`](constructor.md) 创建时没给，是 `'crashed'`。

## 示例

```js
/** @param {WebContents} contents */
function countCrashes(contents) {
  let crashes = 0;
  contents.addEventListener('render-process-gone', (e) => {
    if (e.reason === 'crashed') crashes += 1;
    console.log('网页的进程没了', e.reason, '崩溃次数', crashes);
  });
}
```

**效果**：网页的进程没了时，控制台输出原因；崩溃引起的另外计数。

## 对应的 Android API

`RenderProcessGoneDetail.didCrash()`：`true` 是 `'crashed'`，`false` 是 `'killed'`。

## 参见

- [`WebContentsRenderProcessGoneEvent`](../web-contents-render-process-gone-event.md)
- [`render-process-gone`](../web-contents/render-process-gone-event.md)
- [网页的进程没了之后恢复](../../guides/web-pages.md#网页的进程没了之后恢复)
