---
type: reference
native: "android.webkit.WebView#clearMatches"
---

# `WebContents`：`stopFindInPage()` 方法

**`stopFindInPage()`** 方法结束 [`findInPage()`](findinpage.md) 开始的查找，去掉网页上的高亮。

## 语法

```
stopFindInPage(action)
```

### 参数

**`action`**

结束之后怎么处理找到的地方，字符串，按 `String()` 转换。Android 上只能写 `'clearSelection'`。

| 取值 | 效果 |
| --- | --- |
| `'clearSelection'` | 去掉高亮，结束查找 |
| `'keepSelection'` | 抛 `NotSupportedError`：Android 不能把当前处留成选中的文字 |
| `'activateSelection'` | 抛 `NotSupportedError`：Android 不能点击当前处 |

### 返回值

无（`undefined`）。

结束之后再调 `findInPage(text, { findNext: true })`，是重新查找，不接着上一次的结果移动。没有在查找时调用，什么都不做，不报错。

### 异常

**`TypeError`**

- 没传参数：`Failed to execute 'stopFindInPage' on 'WebContents': 1 argument required, but only 0 present.`
- `action` 不是三个取值之一：`Failed to execute 'stopFindInPage' on 'WebContents': action has no value "clear"; expected one of: "clearSelection", "keepSelection", "activateSelection"`，引号里是传进来的值。

**`DOMException`**

`name` 是 `NotSupportedError`：`action` 是 `'keepSelection'` 或 `'activateSelection'`，比如 `Failed to execute 'stopFindInPage' on 'WebContents': 'keepSelection' is not supported on Android; use 'clearSelection'`。

`name` 是 `InvalidStateError`：

- `WebView` 还没放进页面：`Failed to execute 'stopFindInPage': the view is not attached to an activity`。
- 网页已经销毁：`Failed to execute 'stopFindInPage' on 'WebContents': the web contents is destroyed`。
- 网页的进程没了：`Failed to execute 'stopFindInPage' on 'WebContents': the web page's process is gone; create a new WebView`。

`action` 先检查：视图自由时 `action` 写错，抛的是 `TypeError` 或 `NotSupportedError`。

## 示例

```js
/** @param {WebContents} contents */
function closeFindBar(contents) {
  contents.stopFindInPage('clearSelection');
}
```

**效果**：网页上查找的高亮去掉了。

## 对应的 Android API

`WebView.clearMatches()`。Java 没有参数；`action` 的三个取值照 Electron 的 `contents.stopFindInPage()`，Android 只有 `'clearSelection'` 这一种。

## 参见

- [`findInPage()`](findinpage.md)
- [`found-in-page`](found-in-page-event.md)
