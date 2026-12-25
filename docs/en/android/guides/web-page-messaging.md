# Messaging between a web page and the app

This guide covers how a web page calls the app's features, how it asks the app for a result, and how the app notifies the page. On the page side you use `ipcRenderer` and `contextBridge` in a preload script; see [Preload scripts](../api/web-view.md#preload-scripts). On the app side you use the [`ipc-message`](../api/web-contents/ipc-message-event.md) event, [`ipc`](../api/web-contents/ipc.md), and [`send()`](../api/web-contents/send.md) of [`WebContents`](../api/web-contents.md).

To only read the content of a page or change it, you don't need messages: use [`executeJavaScript()`](../api/web-contents/executejavascript.md); see [Displaying web pages](web-pages.md#reading-the-content-of-a-page).

## Recommended approach

- **Give a preload script only to pages you control.** Don't give one to a `WebView` that loads a third-party site, so that page has no message channel. When one app has both your own pages and third-party pages, create two `WebView`s.
- **Check every message on the app side.** The preload script and the page's scripts aren't isolated from each other: any script in the page can send messages, and the arguments can be any value. For how to write this, see [Checking every message on the app side](#checking-every-message-on-the-app-side).
- **Use `will-navigate` to restrict where the page can go.** Once the page navigates to another site, that site's scripts get the message channel too. For how to write this, see [Only letting the page go to your own domain](web-pages.md#only-letting-the-page-go-to-your-own-domain).
- **The fewer methods a preload script provides, the better, and each method should do one thing.** Provide concrete methods such as `share(id)`, not generic ones such as "run any command" or "read any key".

For the reasons, see [Web content is untrusted](../api/web-view.md#web-content-is-untrusted).

## Your first message

When a page wants the app to do something (share, close the page, get the sign-in state), there are two steps: use a **preload script** to put an object in the page, and have the page call that object; the object's methods send messages to the app.

A preload script is a separate JS file, placed under the project's `assets/` and bundled with the app. It runs in the page, not in the app's JS, so it can't be written into `main.js` and can't use any object on the app side. It can use two names, `ipcRenderer` and `contextBridge`. In the following, the preload script and the code in the page are not type-checked.

```javascript
// The project's assets/web/preload.js
contextBridge.exposeInMainWorld('app', {
  share: (id) => ipcRenderer.send('share', id),
});
```

On the app side, starting from a blank app, specify the preload script when creating the `WebView`, and listen for messages:

```js
application.addEventListener('activitycreate', (e) => {
  const web = new WebView({ webPreferences: { preload: 'web/preload.js' } });
  e.activity.contentView = web;

  web.webContents.addEventListener('ipc-message', (event) => {
    if (event.channel === 'share') console.log('The page wants to share', event.args[0]);
  });
  web.webContents.loadURL('https://my.app/').catch(() => {});
});
```

In the page:

```html
<button onclick="app.share(42)">Share</button>
```

**Effect**

- When the page calls `app.share(42)` (for example when the user taps that button), the app's console logs `The page wants to share 42`.
- In the page, `typeof app` is `'object'`. It is already there when the page's first script runs. The page can't replace `window.app` with another value.
- `ipcRenderer` and `contextBridge` can only be used by the preload script; in the page, `typeof ipcRenderer` is `'undefined'`.
- Each time the page switches to a new document, the preload script runs again.
- When the preload script's file can't be read or has a syntax error, `new WebView` throws immediately. When it throws an exception while running, the page loads as usual and [`preload-error`](../api/web-contents/preload-error-event.md) is dispatched on `webContents`.

The sections below reuse a `web` that has a preload script and is already in the activity. To try a section on its own, write this line first:

```js
const web = new WebView({ webPreferences: { preload: 'web/preload.js' } });
```

## Checking every message on the app side

Any script in the page (including third-party scripts it pulls in) can call `app.share`, and can also bypass it and send messages directly. Treat everything received in [`ipc-message`](../api/web-contents/ipc-message-event.md) as untrusted input and check it.

```js
const contents = web.webContents;

contents.addEventListener('ipc-message', (e) => {
  // Accept messages only when the page is on your own site
  if (!contents.getURL().startsWith('https://my.app/')) return;

  if (e.channel === 'share') {
    const id = e.args[0];
    // Check both the type and the range of the argument
    if (typeof id !== 'number' || !Number.isInteger(id) || id <= 0) return;
    console.log('Share', id);
  }
});
```

**Effect**

- When the page is under `https://my.app/` and sends `share` with a positive integer, the console logs `Share` and that number.
- When the page has navigated to another site, or the argument isn't a positive integer, the message is ignored.

Messages an `<iframe>` sends into the channel don't reach the app, so they need no separate check.

## Letting a page ask the app for a result

When the page needs to wait for the app to give back a value, the preload script uses `ipcRenderer.invoke()`, and the app side registers a handler with [`ipc.handle()`](../api/web-contents/ipc.md).

```javascript
// The project's assets/web/preload.js
contextBridge.exposeInMainWorld('app', {
  getUser: () => ipcRenderer.invoke('get-user'),
});
```

```js
web.webContents.ipc.handle('get-user', async (event) => {
  // The handler's return value is handed to the page. Return only data this page should see
  if (!event.sender.getURL().startsWith('https://my.app/')) throw new Error('not allowed');
  return { name: application.storage.get('name') };
});
```

In the page:

```javascript
const user = await app.getUser();
```

**Effect**

- When the page is under `https://my.app/`, `user` in the page is the object the handler returned. The handler can be asynchronous, and the page waits until it returns.
- When the page is on another site, the Promise on the page side is rejected with an `Error` whose `message` is `Error invoking remote method 'get-user': Error: not allowed`.
- When the handler throws another exception, the page side is rejected the same way, with a `message` of `Error invoking remote method 'get-user': ` followed by the error converted to a string on this side.
- When the app hasn't registered this channel, the page side is rejected with a `message` of `Error invoking remote method 'get-user': Error: No handler registered for 'get-user'`.

A channel can have only one handler; registering again throws `Error`: `Attempted to register a second handler for 'get-user'`. To replace a handler, first call `ipc.removeHandler('get-user')`. Handlers can be registered before the `WebView` is put in an activity.

## The app notifying the page

The app sends with [`webContents.send()`](../api/web-contents/send.md), and the preload script receives with `ipcRenderer.on()`.

```javascript
// The project's assets/web/preload.js
ipcRenderer.on('theme', (event, name) => {
  document.documentElement.dataset.theme = name;
});
```

```js
web.webContents.addEventListener('did-finish-load', () => {
  web.webContents.send('theme', 'dark');
});
```

**Effect**

- Each time the page finishes loading, `<html>` gets `data-theme="dark"`.
- When the page hasn't started loading, or has no preload script, nobody receives this message and it is dropped without an error. So send after `did-finish-load`.
- When an argument contains a function, `send` throws `DataCloneError` immediately: `send: argument 1: function cannot be sent; only null, strings, finite numbers, booleans, arrays and plain objects of those`.

To receive only once, use `ipcRenderer.once()`; to stop receiving, use `ipcRenderer.off()` or `ipcRenderer.removeAllListeners()`.

A message the preload script receives also can't be assumed to come from the app: the page's scripts can pose as the app and push messages into the channel.

## When the page has scripts disabled

When the page has disabled all scripts with a content security policy (`Content-Security-Policy`), the page's own scripts don't run, but the preload script still runs, messages are still sent and received, and `executeJavaScript()` still works.

## What a message can carry

The arguments of a message the page sends and the result of `invoke()` are passed as JSON: numbers, strings, booleans, `null`, arrays, and plain objects arrive as they are; dates become strings and a `Map` becomes `{}`; with a function, the page side throws `TypeError` immediately. The arguments the app sends with `send()` can only be `null`, strings, finite numbers, booleans, arrays, and plain objects; values such as dates, `Map`, and `NaN` throw `DataCloneError` immediately, so convert them first yourself, for example a date to milliseconds with `getTime()`. For all the rules, see [How values are passed](../api/web-contents.md#how-values-are-passed).

## See also

- [Preload scripts](../api/web-view.md#preload-scripts): all members of `ipcRenderer` and `contextBridge`, when they run, and whether they are isolated from the page's scripts
- [`ipc-message`](../api/web-contents/ipc-message-event.md): one-way messages from the page
- [`ipc`](../api/web-contents/ipc.md): answering the page's requests
- [`send()`](../api/web-contents/send.md): the app sending to the page
- [Displaying web pages](web-pages.md)
