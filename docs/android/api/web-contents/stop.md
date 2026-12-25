---
type: reference
native: "android.webkit.WebView#stopLoading"
---

# `WebContents`：`stop()` 方法

**`stop()`** 方法停掉正在进行的加载。

## 语法

```
stop()
```

### 参数

无。

### 返回值

无（`undefined`）。

还没完成的 [`loadURL()`](loadurl.md) 或 [`loadFile()`](loadfile.md)，`Promise` 以 `DOMException` 拒绝，`name` 是 `'AbortError'`。被停掉的这一次加载不派发 [`did-finish-load`](did-finish-load-event.md)，派发 [`did-stop-loading`](did-stop-loading-event.md)。没有正在进行的加载时什么都不做。

### 异常

**`DOMException`**

`name` 是 `InvalidStateError`：

- `WebView` 还没放进页面：`Failed to execute 'stop': the view is not attached to an activity`。
- 网页已经销毁：`Failed to execute 'stop' on 'WebContents': the web contents is destroyed`。
- 网页的进程没了：`Failed to execute 'stop' on 'WebContents': the web page's process is gone; create a new WebView`。

## 示例

```js
/** @param {WebContents} contents */
function startAndStop(contents) {
  const loading = contents.loadURL('https://example.com/large-page');
  setTimeout(() => contents.stop(), 300);
  loading.catch((err) => console.log(err.name));
}
```

**结果**：300 毫秒时还没加载完的话，控制台输出 `AbortError`。

## 对应的 Android API

`WebView.stopLoading()`。写法照 Electron 的 `contents.stop()`。

## 参见

- [`loadURL()`](loadurl.md)
- [`isLoading()`](isloading.md)
