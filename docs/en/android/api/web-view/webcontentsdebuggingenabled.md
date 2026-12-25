---
type: reference
native: "android.webkit.WebView#setWebContentsDebuggingEnabled"
---

# `WebView.webContentsDebuggingEnabled` static property

The **`WebView.webContentsDebuggingEnabled`** static property decides whether the web pages in the app can be inspected from a computer with Chrome's developer tools: while the phone is connected to the computer by cable, opening `chrome://inspect` in Chrome on the computer lets you view and change the web page's elements and see its console and network requests.

## Value

A boolean.

- Readable: yes.
- Writable: yes. The value written is read back as is.
- Default: `false`.
- One switch for the whole app; it covers every web page in the app, regardless of which `WebView`. It can be read and written without creating a `WebView` first.
- When `true`, the app's web pages show up in `chrome://inspect` and can be inspected; when `false`, they can't.
- Only JS itself changes it, so there is no change event.

### Invalid values

There are no invalid values: the value written is converted with `Boolean()`. Writing `1` gives `true`; writing `0`, `''`, or `null` gives `false`.

## Examples

```js
WebView.webContentsDebuggingEnabled = true;
console.log(WebView.webContentsDebuggingEnabled);
```

**Effect**

- The console prints `true`.
- While the phone is connected to the computer, opening `chrome://inspect` in Chrome on the computer lists the app's web pages; clicking "inspect" opens the developer tools.

> **Note**: Once it is on, a computer connected to this phone by cable can view and change the content and data of the app's web pages. Don't turn it on in the app you ship to users.

## Corresponding Android API

`WebView.setWebContentsDebuggingEnabled(boolean)`. Java has only the method that sets it, none that reads it; here it is a readable and writable static property, and reading gives the value JS last wrote.

## See also

- [`WebView`](../web-view.md)
- [`console-message`](../web-contents/console-message-event.md): read the web page's console output inside the app, without a computer
