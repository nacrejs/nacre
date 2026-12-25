---
type: reference
native: "androidx.webkit.JavaScriptReplyProxy#postMessage"
---

# `WebContents`: `send()` method

The **`send()`** method sends a message to the web page's preload script. The preload script receives it with `ipcRenderer.on(channel, listener)`.

## Syntax

```
send(channel, ...args)
```

### Parameters

**`channel`**

The channel name, a string. It is converted with `String()`. The web page side dispatches to listeners by channel name.

**`...args`**

Any number of arguments, handed unchanged to the listener on the web page side, after the event object. Only `null`, strings, finite numbers, booleans, arrays, and plain objects made of these values are allowed. `undefined` is treated as `null`.

### Return value

None (`undefined`).

It returns as soon as the message is sent, without waiting for the web page to receive it. In the following cases nobody receives the message, and it is simply dropped without an error:

- The web page side isn't listening on this channel with `ipcRenderer.on()`.
- The `WebView` has no [preload script](../web-view.md#preload-scripts) configured.
- The web page hasn't started loading yet, and the preload script hasn't run.

### Exceptions

**`DOMException`**

- `name` is `DataCloneError`: the arguments can't be carried over. The error says which argument and which position, for example `send: argument 1: function cannot be sent; only null, strings, finite numbers, booleans, arrays and plain objects of those`, `send: argument 2: only plain objects can be sent, got Date`. A date, `Map`, `NaN`, `Infinity`, a function, a Symbol, and an object with a cycle all fail this way.
- `name` is `InvalidStateError`: the `WebView` hasn't been put in an activity yet (`Failed to execute 'send': the view is not attached to an activity`), the web page is already destroyed, or the web page's process is gone.

## Description

`send()` can only send to the preload script. The web page's own scripts can't receive it, unless the preload script passes it on with `contextBridge.exposeInMainWorld()`.

Any script in the web page can pose as the app and put messages into the channel, so a message the preload script receives can't be assumed to come from the app.

## Examples

On the app side:

```js
/** @param {WebContents} contents */
function setTheme(contents) {
  contents.addEventListener('did-finish-load', () => {
    contents.send('theme', 'dark', { fontScale: 1.2 });
  });
}
```

In the preload script (`assets/web/preload.js` in the project):

```javascript
ipcRenderer.on('theme', (event, name, options) => {
  document.documentElement.dataset.theme = name;
  document.documentElement.style.fontSize = options.fontScale * 100 + '%';
});
```

**Effect**: After each load finishes, the web page's `<html>` has `data-theme="dark"` and the font size is enlarged to 120%.

Convert values such as dates yourself first:

```js
/** @param {WebContents} contents */
function sendTime(contents) {
  contents.send('now', Date.now());
}
```

**Effect**: The web page side receives a number of milliseconds, and turns it back into a date with `new Date(ms)`.

## Corresponding Android API

AndroidX `webkit`'s `JavaScriptReplyProxy.postMessage(String)`. In JS you don't build the JSON yourself, and the arguments are checked before sending. The shape follows Electron's `contents.send(channel, ...args)`.

## See also

- [`ipc-message`](ipc-message-event.md): the other direction, from the web page to the app
- [`ipc`](ipc.md): the web page asking the app for a result
- [Having the app notify the web page](../../guides/web-page-messaging.md#the-app-notifying-the-page)
