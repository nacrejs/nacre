---
type: reference
native: "android.webkit.WebView#goBack"
---

# `WebContents`：`navigationHistory` 属性

**`navigationHistory`** 只读属性是这张网页的后退和前进：能不能后退、前进，跳到历史里的哪一页，历史里有哪几页，清掉历史。

## 值

一个对象，有下面这些方法。

- 可读：是。
- 可写：否。给它赋值抛 `TypeError`。
- 每次读是同一个对象。

后退和前进的记录在网页里：用户在网页里点链接、App 调 [`loadURL()`](loadurl.md) 都会加一条。

历史是一个列表，从旧到新排，下标从 0 数，最早的那一页是 0。当前这一页的下标是 [`getActiveIndex()`](#navigationhistorygetactiveindex)：排在它前面的是可以后退回去的，排在它后面的是可以前进回去的。列表里的一项是一个冻结的对象 `{ url, title }`：那一页的地址和标题。

| 方法 | 作用 |
| --- | --- |
| [`canGoBack()`](#navigationhistorycangoback)、[`canGoForward()`](#navigationhistorycangoforward) | 能不能后退、前进一页 |
| [`goBack()`](#navigationhistorygoback)、[`goForward()`](#navigationhistorygoforward) | 后退、前进一页 |
| [`canGoToOffset()`](#navigationhistorycangotooffset) | 能不能往前或往后跳几页 |
| [`goToOffset()`](#navigationhistorygotooffset) | 往前或往后跳几页 |
| [`goToIndex()`](#navigationhistorygotoindex) | 跳到列表里的某一页 |
| [`getActiveIndex()`](#navigationhistorygetactiveindex) | 当前这一页的下标 |
| [`length()`](#navigationhistorylength) | 列表里有几页 |
| [`getEntryAtIndex()`](#navigationhistorygetentryatindex) | 列表里的某一页 |
| [`getAllEntries()`](#navigationhistorygetallentries) | 列表里的全部页 |
| [`clear()`](#navigationhistoryclear) | 清掉历史，只留当前这一页 |

## `navigationHistory.canGoBack()`

### 语法

```
navigationHistory.canGoBack()
```

### 返回值

布尔值。有上一张网页可以退回去时是 `true`。视图自由时是 `false`。

### 异常

**`DOMException`**

网页已经销毁：`name` 是 `InvalidStateError`，`Failed to execute 'canGoBack' on 'WebContents': the web contents is destroyed`。

## `navigationHistory.canGoForward()`

### 语法

```
navigationHistory.canGoForward()
```

### 返回值

布尔值。后退过、还有下一张网页可以回去时是 `true`。视图自由时是 `false`。

### 异常

**`DOMException`**

网页已经销毁：`name` 是 `InvalidStateError`，`Failed to execute 'canGoForward' on 'WebContents': the web contents is destroyed`。

## `navigationHistory.goBack()`

退回上一张网页。派发一轮加载事件，不派发 `will-navigate`。不能后退时什么都不做，不报错。

### 语法

```
navigationHistory.goBack()
```

### 返回值

无（`undefined`）。退回去的网页什么时候加载完，听 [`did-stop-loading`](did-stop-loading-event.md)。

### 异常

**`DOMException`**

`name` 是 `InvalidStateError`：

- `WebView` 还没放进页面：`Failed to execute 'goBack': the view is not attached to an activity`。
- 网页已经销毁：`Failed to execute 'goBack' on 'WebContents': the web contents is destroyed`。
- 网页的进程没了：`Failed to execute 'goBack' on 'WebContents': the web page's process is gone; create a new WebView`。

## `navigationHistory.goForward()`

回到后退之前的那一张网页。派发一轮加载事件，不派发 `will-navigate`。不能前进时什么都不做，不报错。

### 语法

```
navigationHistory.goForward()
```

### 返回值

无（`undefined`）。

### 异常

和 `goBack()` 相同，引号里的方法名是 `goForward`。

## `navigationHistory.canGoToOffset()`

说明能不能从当前这一页往前或往后跳 `offset` 页。

### 语法

```
navigationHistory.canGoToOffset(offset)
```

### 参数

**`offset`**

整数，负数往后退，正数往前进：`-1` 是上一页，`-2` 是上上页，`1` 是前进一页。按 `Number()` 转换，再向零取整。

### 返回值

布尔值。历史里有那一页时是 `true`，没有时是 `false`。视图自由时是 `false`。

比如历史里有三页、当前是最后一页时，`canGoToOffset(-2)` 是 `true`，`canGoToOffset(-3)` 和 `canGoToOffset(1)` 是 `false`。

### 异常

**`TypeError`**

- 没传参数：`Failed to execute 'canGoToOffset' on 'NavigationHistory': 1 argument required, but only 0 present.`
- `offset` 不是有限的数：`Failed to execute 'canGoToOffset' on 'NavigationHistory': expected a finite number, got "x"`，最后是传进来的值。

**`DOMException`**

网页已经销毁：`name` 是 `InvalidStateError`，`Failed to execute 'canGoToOffset' on 'WebContents': the web contents is destroyed`。

## `navigationHistory.goToOffset()`

从当前这一页往前或往后跳 `offset` 页。和 `goBack()` 一样派发一轮加载事件，不派发 `will-navigate`。

### 语法

```
navigationHistory.goToOffset(offset)
```

### 参数

**`offset`**

整数，负数往后退，正数往前进。按 `Number()` 转换，再向零取整。

### 返回值

无（`undefined`）。跳到的网页什么时候加载完，听 [`did-stop-loading`](did-stop-loading-event.md)。

### 异常

**`TypeError`**

- 没传参数：`Failed to execute 'goToOffset' on 'NavigationHistory': 1 argument required, but only 0 present.`
- `offset` 不是有限的数：`Failed to execute 'goToOffset' on 'NavigationHistory': expected a finite number, got "x"`。

**`RangeError`**

历史里没有那一页：`Failed to execute 'goToOffset' on 'NavigationHistory': there is no entry at offset 5`，最后是传进来的数。跳之前可以先用 `canGoToOffset()` 问。

**`DOMException`**

`name` 是 `InvalidStateError`：

- `WebView` 还没放进页面：`Failed to execute 'goToOffset': the view is not attached to an activity`。
- 网页已经销毁：`Failed to execute 'goToOffset' on 'WebContents': the web contents is destroyed`。
- 网页的进程没了：`Failed to execute 'goToOffset' on 'WebContents': the web page's process is gone; create a new WebView`。

## `navigationHistory.goToIndex()`

跳到历史列表里下标是 `index` 的那一页。和 `goBack()` 一样派发一轮加载事件，不派发 `will-navigate`。

### 语法

```
navigationHistory.goToIndex(index)
```

### 参数

**`index`**

整数，从 0 数，最早的那一页是 0。按 `Number()` 转换，再向零取整。

### 返回值

无（`undefined`）。跳到的网页什么时候加载完，听 [`did-stop-loading`](did-stop-loading-event.md)。

### 异常

**`TypeError`**

- 没传参数：`Failed to execute 'goToIndex' on 'NavigationHistory': 1 argument required, but only 0 present.`
- `index` 不是有限的数：`Failed to execute 'goToIndex' on 'NavigationHistory': expected a finite number, got "x"`。

**`RangeError`**

`index` 是负数，或者不小于 `length()`：`Failed to execute 'goToIndex' on 'NavigationHistory': there is no entry at index 3 (there are 3)`，括号里是列表里有几页。

**`DOMException`**

`name` 是 `InvalidStateError`：

- `WebView` 还没放进页面：`Failed to execute 'goToIndex': the view is not attached to an activity`。
- 网页已经销毁：`Failed to execute 'goToIndex' on 'WebContents': the web contents is destroyed`。
- 网页的进程没了：`Failed to execute 'goToIndex' on 'WebContents': the web page's process is gone; create a new WebView`。

## `navigationHistory.getActiveIndex()`

### 语法

```
navigationHistory.getActiveIndex()
```

### 返回值

数或者 `null`。当前这一页在历史列表里的下标，从 0 数。后退、前进、跳转之后跟着变。视图自由时、还没加载过时是 `null`。

### 异常

**`DOMException`**

网页已经销毁：`name` 是 `InvalidStateError`，`Failed to execute 'getActiveIndex' on 'WebContents': the web contents is destroyed`。

## `navigationHistory.length()`

### 语法

```
navigationHistory.length()
```

`length` 是方法，不是属性，要带括号调用。

### 返回值

数，历史列表里有几页。后退不会让它变小：后退之后，可以前进回去的那几页也算。视图自由时是 `0`。

### 异常

**`DOMException`**

网页已经销毁：`name` 是 `InvalidStateError`，`Failed to execute 'length' on 'WebContents': the web contents is destroyed`。

## `navigationHistory.getEntryAtIndex()`

### 语法

```
navigationHistory.getEntryAtIndex(index)
```

### 参数

**`index`**

整数，从 0 数。按 `Number()` 转换，再向零取整。

### 返回值

一个冻结的对象 `{ url, title }`，或者 `null`。

- `url`：那一页的地址，字符串。
- `title`：那一页的标题，字符串。

`index` 是负数、不小于 `length()` 时是 `null`。视图自由时是 `null`。每次调用返回一个新的对象。

### 异常

**`TypeError`**

- 没传参数：`Failed to execute 'getEntryAtIndex' on 'NavigationHistory': 1 argument required, but only 0 present.`
- `index` 不是有限的数：`Failed to execute 'getEntryAtIndex' on 'NavigationHistory': expected a finite number, got "x"`。

**`DOMException`**

网页已经销毁：`name` 是 `InvalidStateError`，`Failed to execute 'getEntryAtIndex' on 'WebContents': the web contents is destroyed`。

## `navigationHistory.getAllEntries()`

### 语法

```
navigationHistory.getAllEntries()
```

### 返回值

数组，历史列表里的每一页，从旧到新排。每一项是冻结的对象 `{ url, title }`，和 `getEntryAtIndex()` 返回的一样。每次调用返回一个新的数组，改它不影响历史。视图自由时是空数组。

### 异常

**`DOMException`**

网页已经销毁：`name` 是 `InvalidStateError`，`Failed to execute 'getAllEntries' on 'WebContents': the web contents is destroyed`。

## `navigationHistory.clear()`

清掉历史，只留当前这一页。之后 `length()` 是 `1`，留下的是当前这一页，`canGoBack()` 和 `canGoForward()` 是 `false`。

### 语法

```
navigationHistory.clear()
```

### 返回值

无（`undefined`）。

### 异常

**`DOMException`**

`name` 是 `InvalidStateError`：

- `WebView` 还没放进页面：`Failed to execute 'clear': the view is not attached to an activity`。
- 网页已经销毁：`Failed to execute 'clear' on 'WebContents': the web contents is destroyed`。
- 网页的进程没了：`Failed to execute 'clear' on 'WebContents': the web page's process is gone; create a new WebView`。

## 示例

### 后退到上一张网页

```js
/** @param {string} title */
const page = (title) => 'data:text/html;charset=utf-8,' + encodeURIComponent('<title>' + title + '</title>');

/** @param {WebContents} contents */
async function visitTwo(contents) {
  await contents.loadURL(page('first'));
  await contents.loadURL(page('second'));
  const history = contents.navigationHistory;
  console.log(history.canGoBack(), history.canGoForward());
  history.goBack();
}
```

**结果**：控制台输出 `true false`。之后网页退回 `first`，`canGoBack()` 变成 `false`，`canGoForward()` 变成 `true`。

### 用返回键让网页后退

```js
/** @param {Activity} activity @param {WebContents} contents */
function backInPage(activity, contents) {
  activity.handlesBack = true;
  activity.addEventListener('back', () => {
    if (contents.navigationHistory.canGoBack()) contents.navigationHistory.goBack();
  });
}
```

**效果**：用户按返回键或者做返回手势时，网页能后退就后退。返回键的写法见[处理返回键和返回手势](../../guides/back.md)。

### 列出历史里的每一页

```js
/** @param {WebContents} contents */
function printHistory(contents) {
  const history = contents.navigationHistory;
  const active = history.getActiveIndex();
  history.getAllEntries().forEach((entry, i) => {
    console.log(i === active ? '→' : ' ', i, entry.title, entry.url);
  });
}
```

**结果**：依次加载过标题是「一」「二」「三」的三页，当前在「三」时，控制台输出三行，下标是 0、1、2，标题依次是 `一`、`二`、`三`，最后一行前面有 `→`。

### 回到第一页

```js
/** @param {WebContents} contents */
function backToStart(contents) {
  const history = contents.navigationHistory;
  const active = history.getActiveIndex();
  if (active !== null && active > 0) history.goToIndex(0);
}
```

**效果**：网页跳回历史里最早的那一页，`getActiveIndex()` 变成 `0`，之后的几页还在，可以前进回去。已经在第一页时什么都不做。

### 登录之后不让用户退回登录页

```js
/** @param {WebContents} contents */
async function enterHome(contents) {
  await contents.loadURL('https://example.com/home');
  contents.navigationHistory.clear();
}
```

**效果**：历史里只剩 `https://example.com/home` 这一页，`canGoBack()` 是 `false`。用上面「用返回键让网页后退」的写法时，返回键不会再退回登录页。

## 对应的 Android API

| Java（`android.webkit.WebView`） | JS |
| --- | --- |
| `canGoBack()`、`canGoForward()`、`goBack()`、`goForward()` | 同名的方法 |
| `canGoBackOrForward(steps)` | `canGoToOffset(offset)` |
| `goBackOrForward(steps)` | `goToOffset(offset)`。Java 跳不过去时什么都不做，这里抛 `RangeError` |
| `copyBackForwardList()` 的 `getCurrentIndex()`、`getSize()`、`getItemAtIndex()` | `getActiveIndex()`、`length()`、`getEntryAtIndex()`、`getAllEntries()`。Java 的 `WebHistoryItem` 在这里是 `{ url, title }` |
| `clearHistory()` | `clear()` |

Java 没有按下标跳的方法：`goToIndex(index)` 跳的页数是 `index` 减去当前这一页的下标，用 `goBackOrForward()` 跳。写法照 Electron 的 `contents.navigationHistory`。

## 参见

- [后退、前进、刷新](../../guides/web-pages.md#后退前进刷新)
- [`reload()`](reload.md)
