---
type: reference
native: "android.webkit.WebView#clearMatches"
---

# `WebContents`: `stopFindInPage()` method

The **`stopFindInPage()`** method ends the find started by [`findInPage()`](findinpage.md) and removes the highlight from the web page.

## Syntax

```
stopFindInPage(action)
```

### Parameters

**`action`**

What to do with the places found after ending, a string converted with `String()`. On Android only `'clearSelection'` can be written.

| Value | Effect |
| --- | --- |
| `'clearSelection'` | Removes the highlight and ends the find |
| `'keepSelection'` | Throws `NotSupportedError`: Android can't keep the current match as selected text |
| `'activateSelection'` | Throws `NotSupportedError`: Android can't click the current match |

### Return value

None (`undefined`).

After it ends, calling `findInPage(text, { findNext: true })` again finds anew instead of moving within the previous results. Calling it when no find is in progress does nothing and doesn't report an error.

### Exceptions

**`TypeError`**

- No argument is passed: `Failed to execute 'stopFindInPage' on 'WebContents': 1 argument required, but only 0 present.`
- `action` isn't one of the three values: `Failed to execute 'stopFindInPage' on 'WebContents': action has no value "clear"; expected one of: "clearSelection", "keepSelection", "activateSelection"`, with the value passed in inside the quotes.

**`DOMException`**

`name` is `NotSupportedError`: `action` is `'keepSelection'` or `'activateSelection'`, for example `Failed to execute 'stopFindInPage' on 'WebContents': 'keepSelection' is not supported on Android; use 'clearSelection'`.

`name` is `InvalidStateError`:

- The `WebView` hasn't been put in an activity yet: `Failed to execute 'stopFindInPage': the view is not attached to an activity`.
- The web page is already destroyed: `Failed to execute 'stopFindInPage' on 'WebContents': the web contents is destroyed`.
- The web page's process is gone: `Failed to execute 'stopFindInPage' on 'WebContents': the web page's process is gone; create a new WebView`.

`action` is checked first: when the view is free and `action` is wrong, the error thrown is `TypeError` or `NotSupportedError`.

## Examples

```js
/** @param {WebContents} contents */
function closeFindBar(contents) {
  contents.stopFindInPage('clearSelection');
}
```

**Effect**: The find highlight on the web page is removed.

## Corresponding Android API

`WebView.clearMatches()`. Java takes no argument; the three values of `action` follow Electron's `contents.stopFindInPage()`, and Android has only `'clearSelection'`.

## See also

- [`findInPage()`](findinpage.md)
- [`found-in-page`](found-in-page-event.md)
