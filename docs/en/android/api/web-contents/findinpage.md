---
type: reference
native: "android.webkit.WebView#findAllAsync"
---

# `WebContents`: `findInPage()` method

The **`findInPage()`** method finds a piece of text in the web page, highlights the places it is found, and returns the id of this request. How many places were found and which one is current come in the [`found-in-page`](found-in-page-event.md) event.

## Syntax

```
findInPage(text)
findInPage(text, { forward, findNext, matchCase })
```

### Parameters

**`text`**

The text to find, converted with `String()`. It can't be an empty string. Finding ignores case: finding `'apple'` also finds `Apple`.

**`options.forward`**

Optional. A boolean, converted by truthiness; `true` when omitted. It only takes effect when `findNext` is `true`: `true` moves to the next match, `false` to the previous one.

**`options.findNext`**

Optional. A boolean, converted by truthiness; `false` when omitted.

| Value | Effect |
| --- | --- |
| `false` | Finds anew: highlights every place found in the web page and makes one of them the current match |
| `true` | When `text` is the same as in the previous find, it doesn't find anew; the current match moves to the next or previous one according to `forward`. When `text` is different, or the previous find was already ended with [`stopFindInPage()`](stopfindinpage.md), it finds anew, the same as `false` |

**`options.matchCase`**

Optional, converted by truthiness. It can only be omitted or falsy: Android can only find ignoring case, and `true` throws `NotSupportedError`.

When the whole options object is `null` or `undefined`, it is treated as an empty object; a member whose value is `undefined` is treated as not given.

### Return value

A number, the id of this request. On the same `webContents` it starts at 1 and goes up by 1 with each call. The results of this request carry the same id, on [`requestId`](../found-in-page-event/requestid.md).

There are no results yet when the call returns: they come on the next turn as `found-in-page`.

### Exceptions

The arguments are checked first. When the view is free and an argument is wrong, the error thrown is the one for the argument.

**`TypeError`**

- No argument is passed: `Failed to execute 'findInPage' on 'WebContents': 1 argument required, but only 0 present.`
- `text` is an empty string after conversion: `Failed to execute 'findInPage' on 'WebContents': the text is empty`
- options is not an object: `Failed to execute 'findInPage' on 'WebContents': parameter 2 is not of type 'object'.`

**`DOMException`**

`name` is `NotSupportedError`: `matchCase` is `true`, `Failed to execute 'findInPage' on 'WebContents': matchCase is not supported on Android (finding always ignores case)`.

`name` is `InvalidStateError`:

- The `WebView` hasn't been put in an activity yet: `Failed to execute 'findInPage': the view is not attached to an activity`.
- The web page is already destroyed: `Failed to execute 'findInPage' on 'WebContents': the web contents is destroyed`.
- The web page's process is gone: `Failed to execute 'findInPage' on 'WebContents': the web page's process is gone; create a new WebView`.

## Description

One request may dispatch more than one `found-in-page`: the system may first report a count that isn't finished, and the last one has [`finalUpdate`](../found-in-page-event/finalupdate.md) `true`. To show "match N of M", use the one whose `finalUpdate` is `true`.

It is dispatched when nothing is found too, with `matches` and `activeMatchOrdinal` both `0`.

The highlight stays on the web page; call [`stopFindInPage('clearSelection')`](stopfindinpage.md) to end the find and remove the highlight.

## Examples

### Finding a word and reading how many places it's in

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

**Result**

- The console prints `1 / 3`: `apple` and `Apple` both count, 3 places in all, and the current one is the first.
- The three places found are highlighted on the web page.

### Moving to the next and previous match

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

**Result**: Calling `findNext()` after the previous example, `activeMatchOrdinal` of `found-in-page` is `2`; calling `findPrevious()` then goes back to `1`. `matches` stays `3`.

### Matching case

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

**Result**: The console prints `NotSupportedError`. To match only one case, search the page yourself with [`executeJavaScript()`](executejavascript.md).

## Corresponding Android API

`WebView.findAllAsync(String)`; `findNext: true` corresponds to `WebView.findNext(boolean)`, with `forward` as its argument. The results come from the `FindListener` set with `WebView.setFindListener()`. Java has no request id and can't match case. The name and shape follow Electron's `contents.findInPage()`.

## See also

- [`found-in-page`](found-in-page-event.md): the results of the find
- [`FoundInPageEvent`](../found-in-page-event.md)
- [`stopFindInPage()`](stopfindinpage.md): end the find and remove the highlight
