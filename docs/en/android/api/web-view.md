---
type: reference
native: android.webkit.WebView
status: partial
---

# `WebView`

**`WebView`** represents a view that displays a web page. Put it in an activity and have it load a URL, and the web page appears within its bounds, where the user can tap links, fill in forms, and scroll.

`WebView` handles only the view itself: where it is, how big it is, and whether it is shown or hidden are all done with the properties of [`View`](view.md). The web page inside the view is a [`WebContents`](web-contents.md), obtained from the [`webContents`](web-view/webcontents.md) property. Loading URLs, going back and forward, listening to the loading process, running scripts in the page, and exchanging messages with the page all happen on it. Where the web page's cookies, `localStorage`, and cache are stored is decided by the [storage partition](#storage-partitions); to read and write cookies and clear data, the app uses [`Session`](session.md).

The child views inside a `WebView` are managed by the system, so in JS it extends `View`, not `ViewGroup`, and has no `addView()`. A JS class can extend it.

**Inheritance**: `EventTarget` → [`View`](view.md) → `WebView`

For how to display a web page, handle load failures, and restrict which URLs the page can go to, see the guide [Displaying web pages](../guides/web-pages.md). For exchanging messages between the web page and the app, see [Messaging between a web page and the app](../guides/web-page-messaging.md). For cookies and sign-in state, see [Managing a web page's sign-in state](../guides/web-login.md).

## Constructor

[`WebView()`](web-view/constructor.md)

Creates a free `WebView`. You can specify a storage partition, a preload script, and whether the web page's own scripts run, which cannot be changed after creation.

## Static properties

[`WebView.webContentsDebuggingEnabled`](web-view/webcontentsdebuggingenabled.md)

Whether the web pages in the app can be inspected from a computer with Chrome's developer tools. One switch for the whole app, `false` by default.

## Instance properties

Also inherits properties from [`View`](view.md). The inherited properties commonly used on `WebView` are [`layout`](view/layout.md) and [`visibility`](view/visibility.md).

| Property | Description |
| --- | --- |
| [`webContents`](web-view/webcontents.md) <small>read-only</small> | The web page inside the view |

## Instance methods

All inherited from [`View`](view.md).

## Events

`WebView` has no events of its own. The web page's events (loading started, loading finished, loading failed, title changed) are all on [`webContents`](web-contents.md#events).

## The web page exists once the view is in an activity

An activity is a window the system creates for the app; see [`Activity`](activity.md). Like other views, a `WebView` is [free](native-classes.md#a-view-is-created-free) when created. Only after it is put in an activity's tree does the system create the web page on that activity.

| | Free | After it is put in an activity |
| --- | --- | --- |
| Actions such as `loadURL()`, `executeJavaScript()`, `send()`, `reload()`, `stop()`, `goBack()` | Throw `InvalidStateError` on the spot, for example `Failed to execute 'loadURL': the view is not attached to an activity` | Run |
| `getURL()`, `getTitle()` | `''` | The page's current value |
| `isLoading()`, `canGoBack()`, `canGoForward()` | `false` | The page's current value |
| Listening to `webContents` events | Allowed; events start arriving after it is put in an activity | Allowed |
| `webContents`, `session`, `ipc.handle()` | Work as usual | Work as usual |

So put the `WebView` in an activity first, then load.

- **Taking it off the tree does not destroy the web page.** While it is off, it is free again: reading `getURL()` gives an empty string, and actions throw `InvalidStateError`. Put back in the same activity's tree, it is still the original web page.
- **Putting it in a different activity gives a new web page.** The content that was loaded and the history are gone, and you have to load again.
- **When the activity is destroyed, the web page that used it is destroyed with it.** [`destroyed`](web-contents/destroyed-event.md) is dispatched on `webContents`, and after that it can't be used; to show a web page, create a new `WebView` on the new activity.

## Web content is untrusted

A web page's content comes from a server, and the page may also pull in third-party scripts. The app cannot assume the code running in the page is its own.

- **The runtime never automatically gives the web page any of the app's capabilities.** For a `WebView` with no preload script configured, the web page has no way at all to call the app's JS or read the app's files or storage. It can do only what an ordinary web page can do.
- **The message channel is the only way from the web page into the app.** The page has a message channel only if a [preload script](#preload-scripts) was specified with `webPreferences.preload` when the `WebView` was created. What the app does with a message it receives is decided entirely by the app's own listeners.
- **The preload script and the page's scripts are not isolated.** Both run in the same environment. Any script in the page, including third-party scripts, can call the objects the preload script provides, and can also bypass it and post messages directly to the message channel. So checks must be written on the app side.
- **The app does not accept messages sent from an `<iframe>`.** The preload script runs only in the main document, and messages posted to the channel from an `<iframe>` are dropped.

Data from the web page arrives in three places: the channel names and arguments of messages, the result of [`executeJavaScript()`](web-contents/executejavascript.md), and the URL in the [`will-navigate`](web-contents/will-navigate-event.md) event. Treat all three as untrusted input and check their types and value ranges before using them. For how, see [Checking every message on the app side](../guides/web-page-messaging.md#checking-every-message-on-the-app-side).

## Preload scripts

A preload script is a JS file specified with `webPreferences.preload` when the `WebView` is created. It is usually placed under the project's `assets/` and bundled with the app; it can also be a file the app wrote on the phone, and for how to write the path see [`WebView()`](web-view/constructor.md). It runs in the web page, not in the app's JS, so it cannot be written into `main.js` and cannot use any object from the app side.

| | |
| --- | --- |
| When it runs | Each time a web page's document starts loading, before any of the page's own scripts. There is no `<body>` yet at that point |
| Where it runs | Only in the main document. Not inside an `<iframe>` |
| When the page changes | It runs again |
| What it can use | Everything a web page can use (`document`, `window`), plus the two names `ipcRenderer` and `contextBridge`. These two names are not global variables of the web page; the page's own scripts do not have them |
| The page forbids scripts with a Content Security Policy | It still runs, and messages are still sent and received as usual. Only the page's own scripts are restricted |
| It throws while running | The statements before the throw have already run, the page loads as usual, and [`preload-error`](web-contents/preload-error-event.md) is dispatched on `webContents` |

Code in a preload script that uses `ipcRenderer` and `contextBridge` does not take part in `@nacrejs/types` type checking: they exist only in the web page.

### `ipcRenderer`

The web page's end of the message channel.

| Member | What it does |
| --- | --- |
| `send(channel, ...args)` | Sends a one-way message to the app. On the app side, [`ipc-message`](web-contents/ipc-message-event.md) is dispatched. Throws `TypeError` on the spot if an argument contains a function or a Symbol |
| `invoke(channel, ...args)` | Asks the app for a result and returns a `Promise`. The return value of the handler the app registered with [`ipc.handle()`](web-contents/ipc.md) is the value it fulfills with; if the handler throws, or the app did not register this channel, the `Promise` rejects with an `Error` |
| `on(channel, listener)` | Receives messages the app sends with [`send()`](web-contents/send.md). `listener` receives `(event, ...args)`. Returns `ipcRenderer` |
| `addListener(channel, listener)` | Same as `on` |
| `once(channel, listener)` | Same as `on`, but receives only once |
| `off(channel, listener)` | Removes a listener. Returns `ipcRenderer` |
| `removeListener(channel, listener)` | Same as `off` |
| `removeAllListeners([channel])` | Removes all listeners of one channel; when no channel is passed, removes those of all channels |

When `listener` isn't a function, `TypeError: The listener must be a function` is thrown. An exception thrown inside `listener` is printed as an error in the web page's console, and the app side receives a `console-message`.

### `contextBridge`

| Member | What it does |
| --- | --- |
| `exposeInMainWorld(key, api)` | Attaches `api` to the web page's `window[key]`. Once attached, the page can't replace it with another value, but can modify the members of `api`. When `window` already has this name, throws `Error: Cannot bind an API on top of an existing property on the window object` |

## Storage partitions

A storage partition is the set of data where a web page's cookies, `localStorage`, IndexedDB, and cache are kept. Which one to use is specified with `webPreferences.partition` when the `WebView` is created, and it cannot be changed afterward.

| Value of `partition` | Where the data is stored |
| --- | --- |
| Omitted, an empty string, or `'persist:'` | The default set. Shared by all web pages that omit `partition` |
| `'persist:name'` | The set for that name. Shared by web pages written with the same name |

- Different partitions cannot see each other's data (measured: `localStorage` and cookies).
- Each partition's data is stored in the app's own storage and is still there after the app restarts.
- A name without `persist:` throws `NotSupportedError`; see [`WebView()`](web-view/constructor.md#exceptions).

The cookies in a partition are read and written by the app, and its data is cleared by the app; see [`Session`](session.md).

A web page's cookies belong only to the web page. When [`fetch`](fetch.md) sends a request it does not carry these cookies, and it does not store the cookies the server sends back.

## The WebView version on the phone

The web page is displayed by Android System WebView on the phone. It is the component in the system responsible for displaying web pages, and it is updated separately from the Android system. The items below need a recent enough version of it. When it is too old, `NotSupportedError` is thrown on the spot (a method that returns a `Promise` rejects with it), and the error says which item is missing:

- `webPreferences.preload`: the preload script and messages.
- `webPreferences.partition` written as a name, and [`session.fromPartition()`](session/frompartition.md) written as a name: named partitions.
- [`cookies.get()`](session/cookies-get.md) and [`cookies.remove()`](session/cookies-remove.md): reading cookies.
- [`clearStorageData()`](session/clearstoragedata.md) without `storages`: clearing everything.

If you don't use these items, the rest of the members of `WebView` and `webContents` work as usual. On a Pixel 6 (Android 17, WebView 157) all of these items work.

## Web features that differ from a browser

| Web feature | In `WebView` |
| --- | --- |
| Tapping links, submitting forms, navigating from script | Normal. The app can block them with [`will-navigate`](web-contents/will-navigate-event.md) |
| Scripts | On by default. Turn them off with `webPreferences: { javascript: false }` when creating the `WebView` |
| `localStorage` | On, stored in the [storage partition](#storage-partitions) |
| Plain `http://` URLs | Hosts listed in `cleartextDomains` of `nacre.config.json` can be loaded; see [Configuring the app](../guides/project-config.md). Hosts not listed are blocked by the system and loading fails |
| `alert()`, `confirm()`, `prompt()` | No dialog is shown. `alert()` returns immediately, `confirm()` returns `false`, and `prompt()` returns `null`. |
| Opening a new window (`window.open`, links with `target="_blank"`) | No new window is opened. |
| The web page's `console` output | Does not appear in the app's log. To see it, the app listens to [`console-message`](web-contents/console-message-event.md) |

## Examples

### A web page that fills the screen

Starting from a blank app, show a web page that fills the area inside the system bars, and print the loading process to the console.

```js
application.addEventListener('activitycreate', (e) => {
  const activity = e.activity;
  const root = new LinearLayout();
  root.orientation = 'vertical';

  // 1. Create a WebView whose width and height fill the parent view
  const web = new WebView();
  web.layout = { width: 'matchParent', height: 'matchParent' };
  root.addView(web);
  activity.contentView = root;

  // Content fills the whole screen by default. Pull it in by the height of the status bar and navigation bar
  activity.addEventListener('windowinsetschange', () => {
    const insets = activity.windowInsets;
    if (insets === null) return;
    root.paddingTop = insets.systemBars.top;
    root.paddingBottom = insets.systemBars.bottom;
  });

  // 2. Everything about the web page is on webContents
  const contents = web.webContents;
  contents.addEventListener('did-navigate', (event) => {
    console.log('Arrived at', event.url);
  });
  contents.addEventListener('page-title-updated', (event) => {
    console.log('Title', event.title);
  });
  contents.addEventListener('did-fail-load', (event) => {
    console.log('Load failed', event.errorCode, event.validatedURL);
  });

  // 3. You can load only after it is in an activity. The returned Promise fulfills when loading finishes
  contents.loadURL('https://example.com/').then(() => {
    console.log('Loaded', contents.getURL());
  }, () => {});
});
```

**Effect**

- The screen shows the web page from example.com, with its top edge below the status bar and its bottom edge above the navigation bar.
- The console prints `Arrived at https://example.com/`, `Loaded https://example.com/`, and `Title Example Domain`. The title line may appear only after the "Loaded" line.
- When loading fails, it prints `Load failed`, the error code, and the URL; for example, when the domain name can't be resolved the error code is `-2`.

### Using a separate partition

```js
const shop = new WebView({ webPreferences: { partition: 'persist:shop' } });
const other = new WebView();
console.log(shop.webContents.session === session.fromPartition('persist:shop'));
console.log(other.webContents.session === session.defaultSession);
```

**Result**: Prints `true` twice. `shop`'s data is stored in the `persist:shop` set, separate from the default partition.

## Corresponding Android API

| Java | JS |
| --- | --- |
| `new WebView(context)` | `new WebView()` |
| `webView.getSettings().setJavaScriptEnabled(true)`, `setDomStorageEnabled(true)` | Already the default |
| `webView.getSettings().setJavaScriptEnabled(false)` | `new WebView({ webPreferences: { javascript: false } })` |
| `WebView.setWebContentsDebuggingEnabled(enabled)` | `WebView.webContentsDebuggingEnabled = enabled` |
| `WebViewCompat.setProfile(webView, name)` (AndroidX `webkit`) | `new WebView({ webPreferences: { partition: 'persist:name' } })` |
| `WebViewCompat.addDocumentStartJavaScript(…)` plus `WebViewCompat.addWebMessageListener(…)` (AndroidX `webkit`) | `new WebView({ webPreferences: { preload } })` |
| Callbacks of `WebViewClient` and `WebChromeClient` | Events on `webContents` |

The names and style of the `webContents` and `session` group follow Electron.

## See also

- [Displaying web pages](../guides/web-pages.md): the complete way to load, handle failures, restrict navigation, and show local pages
- [Messaging between a web page and the app](../guides/web-page-messaging.md): the complete way to write preload scripts and messages
- [`WebContents`](web-contents.md): the web page inside the view; loading and events are on it
- [`Session`](session.md): read and write the web page's cookies, clear data
- [`View`](view.md): the position, size, and show/hide of a `WebView` all use its members
- [`fetch`](fetch.md): use it when you only want data and don't need to display a web page
