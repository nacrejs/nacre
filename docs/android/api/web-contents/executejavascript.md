---
type: reference
native: "android.webkit.WebView#evaluateJavascript"
---

# `WebContents`：`executeJavaScript()` 方法

**`executeJavaScript()`** 方法在网页里执行一段代码，把结果带回来。

## 语法

```
executeJavaScript(code)
```

### 参数

**`code`**

要执行的代码，字符串。按 `String()` 转换。代码在网页里执行，能用网页的 `document`、`window`，用不了 App 这边的任何变量。

### 返回值

`Promise<any>`，兑现成代码的结果。

代码分两种写法，结果不一样：

| 写法 | 例子 | 结果 |
| --- | --- | --- |
| 一个表达式 | `'document.title'`、`'fetch("/api").then((r) => r.status)'`、`'await Promise.resolve(5)'` | 表达式的值。值是 `Promise` 时等它兑现。表达式里可以写 `await`。结尾的分号和行注释不影响 |
| 多条语句 | `'var a = 1; a + 1'` | 最后一条语句的值。**不等** `Promise` |

结果按 JSON 带回来，规则见[值怎么传](../web-contents.md#值怎么传)：数、字符串、布尔、`null`、数组、普通对象原样到，`undefined` 还是 `undefined`，日期变成字符串，`NaN` 变成 `null`，`Map` 变成 `{}`。

| 情况 | 结果 |
| --- | --- |
| 网页里抛了异常，或者表达式的 `Promise` 被拒绝 | 以 `Error` 拒绝，`message` 是网页里那个错误转成字符串的样子，比如 `throw new Error("boom")` 得到 `Error: boom` |
| 代码有语法错 | 以 `Error` 拒绝，`message` 以 `SyntaxError` 开头 |
| 结果是函数 | 以 `TypeError` 拒绝：`executeJavaScript: the result is a function and cannot be sent back` |
| 结果是 DOM 节点 | 以 `TypeError` 拒绝：`executeJavaScript: the result is a DOM node and cannot be sent back` |
| 多条语句的结果是 `Promise` | 以 `TypeError` 拒绝：`executeJavaScript: the result of multiple statements is a Promise and is not awaited; write a single expression to wait for it` |
| 结果出来之前网页换成了别的文档（跳转、加载了别的地址） | 以 `DOMException` 拒绝，`name` 是 `'AbortError'`：`executeJavaScript: the page navigated before the script finished` |
| 结果出来之前调了 [`close()`](close.md) | 以 `DOMException` 拒绝，`name` 是 `'AbortError'` |
| 结果出来之前网页的进程没了 | 以 `DOMException` 拒绝，`name` 是 `'AbortError'` |

### 异常

**`DOMException`**

`name` 是 `InvalidStateError`，当场抛，不返回 `Promise`：

- `WebView` 还没放进页面：`Failed to execute 'executeJavaScript': the view is not attached to an activity`。
- 网页已经销毁：`Failed to execute 'executeJavaScript' on 'WebContents': the web contents is destroyed`。
- 网页的进程没了：`Failed to execute 'executeJavaScript' on 'WebContents': the web page's process is gone; create a new WebView`。

## 说明

- **多条语句里声明的函数和 `var` 变量进了网页的全局。** 执行 `'function f() { return 9; }'` 之后，再执行 `'f()'` 得到 `9`。
- **网页的内容安全策略不挡它。** 网页用 `script-src 'none'` 禁止了一切脚本时，表达式照常执行，`Promise` 照常等。网页的策略不允许 `eval` 时，多条语句也能执行，但网页里抛的异常这边接不到。
- **要在多条语句里等 `Promise`，包成一个立即执行的异步函数**：`'(async () => { const r = await fetch("/api"); return r.status; })()'` 是一个表达式，会等。
- 结果来自网页，属于不可信的输入，用之前检查类型和取值范围。

## 示例

### 读网页里的内容

```js
/** @param {WebContents} contents */
async function inspect(contents) {
  const title = await contents.executeJavaScript('document.title');
  const links = await contents.executeJavaScript('document.querySelectorAll("a").length');
  const sum = await contents.executeJavaScript('var a = 1; a + 1');
  console.log(title, links, sum);
}
```

**结果**：控制台输出网页的标题、链接的个数和 `2`。

### 等网页里的 Promise

```js
/** @param {WebContents} contents */
async function waitInPage(contents) {
  const late = await contents.executeJavaScript('new Promise((r) => setTimeout(() => r("late"), 300))');
  console.log(late);
}
```

**结果**：大约 300 毫秒后控制台输出 `late`。

### 网页里抛了异常

```js
/** @param {WebContents} contents */
async function failInPage(contents) {
  try {
    await contents.executeJavaScript('throw new Error("boom")');
  } catch (err) {
    console.log(err.name, err.message);
  }
}
```

**结果**：控制台输出 `Error Error: boom`。

## 对应的 Android API

`WebView.evaluateJavascript(String, ValueCallback<String>)`。Java 的回调拿到的是 JSON 字符串，不等 `Promise`，网页里抛的异常也不报；JS 里返回一个 `Promise`，兑现成解析好的值，表达式的 `Promise` 会等，网页里的异常变成拒绝。写法照 Electron 的 `contents.executeJavaScript(code)`。

## 参见

- [值怎么传](../web-contents.md#值怎么传)
- [读网页里的内容](../../guides/web-pages.md#读网页里的内容)
- [`send()`](send.md)：给预加载脚本发消息
