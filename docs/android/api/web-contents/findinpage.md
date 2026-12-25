---
type: reference
native: "android.webkit.WebView#findAllAsync"
---

# `WebContents`：`findInPage()` 方法

**`findInPage()`** 方法在网页里查找一段文字，把找到的地方高亮，返回这一次请求的编号。找到几处、当前是第几处，由 [`found-in-page`](found-in-page-event.md) 事件送来。

## 语法

```
findInPage(text)
findInPage(text, { forward, findNext, matchCase })
```

### 参数

**`text`**

要找的文字，按 `String()` 转换，不能是空串。查找不分大小写：找 `'apple'` 也会找到 `Apple`。

**`options.forward`**

可选，布尔值，按真假值转换，不给是 `true`。只在 `findNext` 是 `true` 时起作用：`true` 移到下一处，`false` 移到上一处。

**`options.findNext`**

可选，布尔值，按真假值转换，不给是 `false`。

| 取值 | 效果 |
| --- | --- |
| `false` | 重新查找：高亮网页里所有找到的地方，并把其中一处设为当前处 |
| `true` | `text` 和上一次查找的相同时，不重新查找，当前处按 `forward` 移到下一处或上一处。`text` 不同，或者上一次查找已经用 [`stopFindInPage()`](stopfindinpage.md) 结束了，就和 `false` 一样重新查找 |

**`options.matchCase`**

可选，按真假值转换。只能不给或者是假值：Android 只能不分大小写地查找，给 `true` 抛 `NotSupportedError`。

整个 options 是 `null` 或 `undefined` 时等于空对象；值是 `undefined` 的成员当作没给。

### 返回值

数，这一次请求的编号。同一个 `webContents` 上从 1 开始，每调一次加 1。这一次请求的结果带着同一个编号，在 [`requestId`](../found-in-page-event/requestid.md) 上。

调用返回时还没有结果：结果在下一轮用 `found-in-page` 送来。

### 异常

参数先检查。视图自由时参数写错，抛的是参数的错。

**`TypeError`**

- 没传参数：`Failed to execute 'findInPage' on 'WebContents': 1 argument required, but only 0 present.`
- `text` 转换后是空串：`Failed to execute 'findInPage' on 'WebContents': the text is empty`
- options 不是对象：`Failed to execute 'findInPage' on 'WebContents': parameter 2 is not of type 'object'.`

**`DOMException`**

`name` 是 `NotSupportedError`：`matchCase` 是 `true`，`Failed to execute 'findInPage' on 'WebContents': matchCase is not supported on Android (finding always ignores case)`。

`name` 是 `InvalidStateError`：

- `WebView` 还没放进页面：`Failed to execute 'findInPage': the view is not attached to an activity`。
- 网页已经销毁：`Failed to execute 'findInPage' on 'WebContents': the web contents is destroyed`。
- 网页的进程没了：`Failed to execute 'findInPage' on 'WebContents': the web page's process is gone; create a new WebView`。

## 说明

一次请求可能派发不止一个 `found-in-page`：系统可能先报一个还没数完的数，最后一个的 [`finalUpdate`](../found-in-page-event/finalupdate.md) 是 `true`。要显示「第几处 / 共几处」，用 `finalUpdate` 是 `true` 的那个。

找不到时也派发，`matches` 和 `activeMatchOrdinal` 都是 `0`。

高亮一直留在网页上，调 [`stopFindInPage('clearSelection')`](stopfindinpage.md) 结束查找并去掉高亮。

## 示例

### 找一个词，读出找到几处

```js
/** @param {WebContents} contents */
async function findApple(contents) {
  const html = '<p>apple banana Apple cherry apple</p>';
  await contents.loadURL('data:text/html;charset=utf-8,' + encodeURIComponent(html));
  contents.addEventListener('found-in-page', (e) => {
    if (e.finalUpdate) console.log(e.activeMatchOrdinal + ' / ' + e.matches);
  });
  contents.findInPage('apple');
}
```

**结果**

- 控制台输出 `1 / 3`：`apple` 和 `Apple` 都算，一共 3 处，当前是第 1 处。
- 网页上找到的三处高亮显示。

### 移到下一处、上一处

```js
/** @param {WebContents} contents */
function findNext(contents) {
  contents.findInPage('apple', { findNext: true });
}

/** @param {WebContents} contents */
function findPrevious(contents) {
  contents.findInPage('apple', { findNext: true, forward: false });
}
```

**结果**：接着上一个例子调 `findNext()`，`found-in-page` 的 `activeMatchOrdinal` 是 `2`；再调 `findPrevious()`，回到 `1`。`matches` 一直是 `3`。

### 区分大小写

```js
/** @param {WebContents} contents */
function findExact(contents) {
  try {
    contents.findInPage('Apple', { matchCase: true });
  } catch (err) {
    console.log(err.name);
  }
}
```

**结果**：控制台输出 `NotSupportedError`。要只认某一种大小写，用 [`executeJavaScript()`](executejavascript.md) 在网页里自己找。

## 对应的 Android API

`WebView.findAllAsync(String)`；`findNext: true` 对应 `WebView.findNext(boolean)`，`forward` 是它的参数。结果来自 `WebView.setFindListener()` 设的 `FindListener`。Java 没有请求编号，也不能区分大小写。名字和写法照 Electron 的 `contents.findInPage()`。

## 参见

- [`found-in-page`](found-in-page-event.md)：查找的结果
- [`FoundInPageEvent`](../found-in-page-event.md)
- [`stopFindInPage()`](stopfindinpage.md)：结束查找、去掉高亮
