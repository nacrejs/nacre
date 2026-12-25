---
type: reference
native: "android.webkit.WebView#goBack"
---

# `WebContents`: `navigationHistory` property

The read-only **`navigationHistory`** property is the back and forward of this web page: whether it can go back or forward, going to a page in the history, which pages the history holds, and clearing the history.

## Value

An object with the methods below.

- Readable: yes.
- Writable: no. Assigning to it throws `TypeError`.
- Each read returns the same object.

The back and forward records live in the web page: an entry is added when the user taps a link in the web page or the app calls [`loadURL()`](loadurl.md).

The history is a list ordered from oldest to newest, with indexes counted from 0; the earliest page is 0. The index of the current page is [`getActiveIndex()`](#navigationhistorygetactiveindex): the pages before it are the ones you can go back to, and the pages after it are the ones you can go forward to. An entry of the list is a frozen object `{ url, title }`: that page's address and title.

| Method | What it does |
| --- | --- |
| [`canGoBack()`](#navigationhistorycangoback), [`canGoForward()`](#navigationhistorycangoforward) | Whether it can go back or forward one page |
| [`goBack()`](#navigationhistorygoback), [`goForward()`](#navigationhistorygoforward) | Goes back or forward one page |
| [`canGoToOffset()`](#navigationhistorycangotooffset) | Whether it can go forward or back a number of pages |
| [`goToOffset()`](#navigationhistorygotooffset) | Goes forward or back a number of pages |
| [`goToIndex()`](#navigationhistorygotoindex) | Goes to a page in the list |
| [`getActiveIndex()`](#navigationhistorygetactiveindex) | The index of the current page |
| [`length()`](#navigationhistorylength) | How many pages the list holds |
| [`getEntryAtIndex()`](#navigationhistorygetentryatindex) | A page in the list |
| [`getAllEntries()`](#navigationhistorygetallentries) | Every page in the list |
| [`clear()`](#navigationhistoryclear) | Clears the history, keeping only the current page |

## `navigationHistory.canGoBack()`

### Syntax

```
navigationHistory.canGoBack()
```

### Return value

A boolean. It is `true` when there is a previous web page to go back to. It is `false` while the view is free.

### Exceptions

**`DOMException`**

The web page is already destroyed: `name` is `InvalidStateError`, `Failed to execute 'canGoBack' on 'WebContents': the web contents is destroyed`.

## `navigationHistory.canGoForward()`

### Syntax

```
navigationHistory.canGoForward()
```

### Return value

A boolean. It is `true` after going back, when there is a next web page to return to. It is `false` while the view is free.

### Exceptions

**`DOMException`**

The web page is already destroyed: `name` is `InvalidStateError`, `Failed to execute 'canGoForward' on 'WebContents': the web contents is destroyed`.

## `navigationHistory.goBack()`

Goes back to the previous web page. A round of loading events is dispatched, but not `will-navigate`. When it can't go back, it does nothing and doesn't report an error.

### Syntax

```
navigationHistory.goBack()
```

### Return value

None (`undefined`). To know when the page you went back to has finished loading, listen for [`did-stop-loading`](did-stop-loading-event.md).

### Exceptions

**`DOMException`**

`name` is `InvalidStateError`:

- The `WebView` hasn't been put in an activity yet: `Failed to execute 'goBack': the view is not attached to an activity`.
- The web page is already destroyed: `Failed to execute 'goBack' on 'WebContents': the web contents is destroyed`.
- The web page's process is gone: `Failed to execute 'goBack' on 'WebContents': the web page's process is gone; create a new WebView`.

## `navigationHistory.goForward()`

Returns to the web page you were on before going back. A round of loading events is dispatched, but not `will-navigate`. When it can't go forward, it does nothing and doesn't report an error.

### Syntax

```
navigationHistory.goForward()
```

### Return value

None (`undefined`).

### Exceptions

The same as `goBack()`, with `goForward` as the method name in the quotes.

## `navigationHistory.canGoToOffset()`

Tells whether it can go `offset` pages forward or back from the current page.

### Syntax

```
navigationHistory.canGoToOffset(offset)
```

### Parameters

**`offset`**

An integer; negative goes back, positive goes forward: `-1` is the previous page, `-2` the one before that, `1` is one page forward. Converted with `Number()`, then truncated toward zero.

### Return value

A boolean. It is `true` when the history has that page and `false` when it doesn't. It is `false` while the view is free.

For example, with three pages in the history and the last one current, `canGoToOffset(-2)` is `true`, and `canGoToOffset(-3)` and `canGoToOffset(1)` are `false`.

### Exceptions

**`TypeError`**

- No argument is passed: `Failed to execute 'canGoToOffset' on 'NavigationHistory': 1 argument required, but only 0 present.`
- `offset` isn't a finite number: `Failed to execute 'canGoToOffset' on 'NavigationHistory': expected a finite number, got "x"`, ending with the value passed in.

**`DOMException`**

The web page is already destroyed: `name` is `InvalidStateError`, `Failed to execute 'canGoToOffset' on 'WebContents': the web contents is destroyed`.

## `navigationHistory.goToOffset()`

Goes `offset` pages forward or back from the current page. Like `goBack()`, a round of loading events is dispatched, but not `will-navigate`.

### Syntax

```
navigationHistory.goToOffset(offset)
```

### Parameters

**`offset`**

An integer; negative goes back, positive goes forward. Converted with `Number()`, then truncated toward zero.

### Return value

None (`undefined`). To know when the page you went to has finished loading, listen for [`did-stop-loading`](did-stop-loading-event.md).

### Exceptions

**`TypeError`**

- No argument is passed: `Failed to execute 'goToOffset' on 'NavigationHistory': 1 argument required, but only 0 present.`
- `offset` isn't a finite number: `Failed to execute 'goToOffset' on 'NavigationHistory': expected a finite number, got "x"`.

**`RangeError`**

The history doesn't have that page: `Failed to execute 'goToOffset' on 'NavigationHistory': there is no entry at offset 5`, ending with the number passed in. Ask with `canGoToOffset()` before going.

**`DOMException`**

`name` is `InvalidStateError`:

- The `WebView` hasn't been put in an activity yet: `Failed to execute 'goToOffset': the view is not attached to an activity`.
- The web page is already destroyed: `Failed to execute 'goToOffset' on 'WebContents': the web contents is destroyed`.
- The web page's process is gone: `Failed to execute 'goToOffset' on 'WebContents': the web page's process is gone; create a new WebView`.

## `navigationHistory.goToIndex()`

Goes to the page at index `index` in the history list. Like `goBack()`, a round of loading events is dispatched, but not `will-navigate`.

### Syntax

```
navigationHistory.goToIndex(index)
```

### Parameters

**`index`**

An integer counted from 0; the earliest page is 0. Converted with `Number()`, then truncated toward zero.

### Return value

None (`undefined`). To know when the page you went to has finished loading, listen for [`did-stop-loading`](did-stop-loading-event.md).

### Exceptions

**`TypeError`**

- No argument is passed: `Failed to execute 'goToIndex' on 'NavigationHistory': 1 argument required, but only 0 present.`
- `index` isn't a finite number: `Failed to execute 'goToIndex' on 'NavigationHistory': expected a finite number, got "x"`.

**`RangeError`**

`index` is negative, or not less than `length()`: `Failed to execute 'goToIndex' on 'NavigationHistory': there is no entry at index 3 (there are 3)`, with the number of pages in the list inside the parentheses.

**`DOMException`**

`name` is `InvalidStateError`:

- The `WebView` hasn't been put in an activity yet: `Failed to execute 'goToIndex': the view is not attached to an activity`.
- The web page is already destroyed: `Failed to execute 'goToIndex' on 'WebContents': the web contents is destroyed`.
- The web page's process is gone: `Failed to execute 'goToIndex' on 'WebContents': the web page's process is gone; create a new WebView`.

## `navigationHistory.getActiveIndex()`

### Syntax

```
navigationHistory.getActiveIndex()
```

### Return value

A number or `null`. The index of the current page in the history list, counted from 0. It changes after going back, forward, or to another page. It is `null` while the view is free and before anything has been loaded.

### Exceptions

**`DOMException`**

The web page is already destroyed: `name` is `InvalidStateError`, `Failed to execute 'getActiveIndex' on 'WebContents': the web contents is destroyed`.

## `navigationHistory.length()`

### Syntax

```
navigationHistory.length()
```

`length` is a method, not a property; call it with parentheses.

### Return value

A number: how many pages the history list holds. Going back doesn't make it smaller: after going back, the pages you can go forward to still count. It is `0` while the view is free.

### Exceptions

**`DOMException`**

The web page is already destroyed: `name` is `InvalidStateError`, `Failed to execute 'length' on 'WebContents': the web contents is destroyed`.

## `navigationHistory.getEntryAtIndex()`

### Syntax

```
navigationHistory.getEntryAtIndex(index)
```

### Parameters

**`index`**

An integer counted from 0. Converted with `Number()`, then truncated toward zero.

### Return value

A frozen object `{ url, title }`, or `null`.

- `url`: that page's address, a string.
- `title`: that page's title, a string.

It is `null` when `index` is negative or not less than `length()`. It is `null` while the view is free. Each call returns a new object.

### Exceptions

**`TypeError`**

- No argument is passed: `Failed to execute 'getEntryAtIndex' on 'NavigationHistory': 1 argument required, but only 0 present.`
- `index` isn't a finite number: `Failed to execute 'getEntryAtIndex' on 'NavigationHistory': expected a finite number, got "x"`.

**`DOMException`**

The web page is already destroyed: `name` is `InvalidStateError`, `Failed to execute 'getEntryAtIndex' on 'WebContents': the web contents is destroyed`.

## `navigationHistory.getAllEntries()`

### Syntax

```
navigationHistory.getAllEntries()
```

### Return value

An array of every page in the history list, ordered from oldest to newest. Each item is a frozen object `{ url, title }`, the same as what `getEntryAtIndex()` returns. Each call returns a new array; changing it doesn't affect the history. It is an empty array while the view is free.

### Exceptions

**`DOMException`**

The web page is already destroyed: `name` is `InvalidStateError`, `Failed to execute 'getAllEntries' on 'WebContents': the web contents is destroyed`.

## `navigationHistory.clear()`

Clears the history, keeping only the current page. After that, `length()` is `1`, the page kept is the current one, and `canGoBack()` and `canGoForward()` are `false`.

### Syntax

```
navigationHistory.clear()
```

### Return value

None (`undefined`).

### Exceptions

**`DOMException`**

`name` is `InvalidStateError`:

- The `WebView` hasn't been put in an activity yet: `Failed to execute 'clear': the view is not attached to an activity`.
- The web page is already destroyed: `Failed to execute 'clear' on 'WebContents': the web contents is destroyed`.
- The web page's process is gone: `Failed to execute 'clear' on 'WebContents': the web page's process is gone; create a new WebView`.

## Examples

### Going back to the previous web page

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

**Result**: The console prints `true false`. After that the web page goes back to `first`, `canGoBack()` becomes `false`, and `canGoForward()` becomes `true`.

### Making the back key go back in the web page

```js
/** @param {Activity} activity @param {WebContents} contents */
function backInPage(activity, contents) {
  activity.handlesBack = true;
  activity.addEventListener('back', () => {
    if (contents.navigationHistory.canGoBack()) contents.navigationHistory.goBack();
  });
}
```

**Effect**: When the user presses the back key or makes the back gesture, the web page goes back if it can. For how to write the back key handling, see [Handling the back key and back gesture](../../guides/back.md).

### Listing every page in the history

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

**Result**: After loading three pages titled "one", "two", and "three" in turn, with "three" current, the console prints three lines with indexes 0, 1, and 2, titles `one`, `two`, and `three` in order, and a `→` before the last line.

### Going back to the first page

```js
/** @param {WebContents} contents */
function backToStart(contents) {
  const history = contents.navigationHistory;
  const active = history.getActiveIndex();
  if (active !== null && active > 0) history.goToIndex(0);
}
```

**Effect**: The web page goes back to the earliest page in the history, and `getActiveIndex()` becomes `0`; the pages after it are still there and you can go forward to them. When it is already on the first page, nothing happens.

### Keeping the user from going back to the sign-in page after signing in

```js
/** @param {WebContents} contents */
async function enterHome(contents) {
  await contents.loadURL('https://example.com/home');
  contents.navigationHistory.clear();
}
```

**Effect**: Only `https://example.com/home` is left in the history, and `canGoBack()` is `false`. With the "Making the back key go back in the web page" code above, the back key no longer goes back to the sign-in page.

## Corresponding Android API

| Java (`android.webkit.WebView`) | JS |
| --- | --- |
| `canGoBack()`, `canGoForward()`, `goBack()`, `goForward()` | The methods of the same names |
| `canGoBackOrForward(steps)` | `canGoToOffset(offset)` |
| `goBackOrForward(steps)` | `goToOffset(offset)`. When it can't go there, Java does nothing; here it throws `RangeError` |
| `getCurrentIndex()`, `getSize()`, `getItemAtIndex()` of `copyBackForwardList()` | `getActiveIndex()`, `length()`, `getEntryAtIndex()`, `getAllEntries()`. Java's `WebHistoryItem` is `{ url, title }` here |
| `clearHistory()` | `clear()` |

Java has no method that goes by index: `goToIndex(index)` goes the number of pages that is `index` minus the index of the current page, using `goBackOrForward()`. The shape follows Electron's `contents.navigationHistory`.

## See also

- [Back, forward, and reload](../../guides/web-pages.md#going-back-forward-and-refreshing)
- [`reload()`](reload.md)
