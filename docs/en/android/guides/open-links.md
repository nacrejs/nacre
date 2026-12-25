# Handling links that open the app

This guide covers how to receive a link and go to the matching interface when the user taps a link that points to this app. It uses the [`openurl`](../api/application/openurl-event.md) event on [`application`](../api/application.md); the event object is [`OpenURLEvent`](../api/open-url-event.md).

A link that can open this app is an address with a custom scheme, like `myapp://orders/42`, where `myapp` is a scheme name the app declares itself.

## Recommended approach

- **Register the listener at the top level of `main.js`, on `application`.** If `application` has no listener when the link arrives, the link is lost, and the event isn't replayed. An `openurl` registered on an activity is never dispatched.
- **Build the interface synchronously in the `activitycreate` callback, and only navigate in the `openurl` callback.** When a link opens a new activity along with the app, `openurl` always comes after that activity's `activitycreate`, so the interface is already there when the callback runs. So "the app was opened by a link" and "the app was open and received another link" use the same code.
- **Use `e.activity` to find the interface to navigate.** It is the activity that received the link.
- **The address is external input and can't be trusted directly.** Any app can build an address starting with `myapp://` to open this app; the runtime doesn't check the content of the address and hands it to JS as it is. Navigating to a page by address is fine; operations such as transferring money, changing settings or logging in must not be run on the strength of the parameters in the address alone, and the user should confirm them in the interface.

## A first link

First declare the scheme name in the project's `nacre.config.json`:

```json
{ "urlSchemes": ["myapp"] }
```

A scheme name must start with a lowercase letter, followed by lowercase letters, digits, `+`, `-` and `.`, and doesn't include `://`. Names such as `http` and `https` that aren't custom schemes can't be declared. When it's written wrong, the command that generates the project stops with an error, for example when an uppercase letter is written:

```
nacre: urlSchemes: "MyApp" must be lowercase: Android matches schemes case-sensitively and expects them in lowercase
```

After changing `urlSchemes`, generate the project again and install it on the phone again, see [Configuring the app](project-config.md).

Then listen for `openurl` at the top level of `main.js`. `e.url` is a string; take it apart with [`URL`](../api/url.md):

```js
application.addEventListener('openurl', (e) => {
  const url = new URL(e.url);
  console.log('opened', url.protocol, url.hostname, url.pathname, url.searchParams.get('ref'));
});
```

**Effect**: When the app is opened by `myapp://orders/42?ref=mail`, the console prints `opened myapp: orders /42 mail`.

On a computer you can try it without another app, by having the phone open this address with adb:

```bash
adb shell am start -a android.intent.action.VIEW -d 'myapp://orders/42?ref=mail'
```

### When it is received

| The app's situation at the time | What happens |
| --- | --- |
| There is an activity | The link is handed to the activity that is already there, and no new activity is created. When the app is in the foreground, the activity dispatches `pause` and `resume` in order, with `openurl` on `application` between the two |
| The process is there, but there is no activity at all (the last activity was closed) | The system creates a new activity. `activitycreate` is dispatched first, then `openurl`, then this activity's `start` and `resume` |
| The process isn't there | The system starts the process and runs `main.js` first, then creates a new activity and dispatches `openurl` as in the previous row |

Each link dispatches `openurl` only once.

Cases where `openurl` isn't dispatched:

- The user returns to the app from the home screen or the recent tasks without a link.
- The system recreates the activity, for example when coming back from the recent tasks after the system ended the process: the activity still carries the original link, which doesn't count as being opened this time.
- From Android 17, when the app is updated while in the foreground, the system brings the activity back up with the original link that opened it: this time it isn't dispatched.

## Navigating to a page by link

In the callback, use `e.activity` to find that activity's interface. The example below keeps each activity's root view in a `WeakMap`, and when `myapp://orders/…` is received it puts an order page on top:

```js
/** @type {WeakMap<Activity, FrameLayout>} */
const roots = new WeakMap();

application.addEventListener('activitycreate', (e) => {
  const root = new FrameLayout();
  const home = new TextView();
  home.text = 'Home';
  home.paddingTop = 80;
  home.paddingStart = 24;
  root.addView(home);
  e.activity.contentView = root;
  roots.set(e.activity, root);
});

application.addEventListener('openurl', (e) => {
  const root = roots.get(e.activity);
  if (root === undefined) return;
  const url = new URL(e.url);
  if (url.hostname !== 'orders') return;   // Addresses it doesn't recognize aren't handled
  const page = new TextView();
  page.text = 'Order ' + url.pathname.slice(1);
  page.paddingTop = 80;
  page.paddingStart = 24;
  page.background = new ColorDrawable('#ffffff');
  page.layout = { width: 'matchParent', height: 'matchParent' };
  root.addView(page);
  e.activity.handlesBack = true;
});
```

**Effect**

- Opening `myapp://orders/42` puts a layer on top of the home page, showing "Order 42". When the app has no activity and is opened by this link, the home page is built first, and the order page is put on top right away.
- Opening `myapp://settings` does nothing.

`handlesBack = true` makes JS handle it when the user presses back; for how to go back to the home page, see [Handling the back button and the back gesture](back.md).

The `WeakMap` is keyed by activity: after an activity is destroyed, this entry doesn't keep the activity in memory.

## Simulating an open in a test

Construct an [`OpenURLEvent`](../api/open-url-event.md) yourself and dispatch it on `application`. `activity` must be given:

```js
application.addEventListener('activitycreate', (e) => {
  application.dispatchEvent(new OpenURLEvent('openurl', {
    url: 'myapp://orders/42',
    activity: e.activity,
  }));
});
```

**Effect**: The `openurl` listener is called once, `e.url` is `'myapp://orders/42'`, and `e.activity` is this activity. Nothing happens on the system's side. Without `activity`, or with something that isn't an activity, the constructor throws `TypeError`, see [`OpenURLEvent()`](../api/open-url-event/constructor.md).

## Opening other links from the app

The other way around, to have the system open a link (open a web page in the browser, open another app), use [`application.openURL()`](../api/application/openurl.md):

```js
const opened = await application.openURL('https://example.com');
console.log(opened);
```

**Result**: When the phone has a browser, the browser opens this page and the console prints `true`; this app's activity receives `pause` and `stop` in order. When no app can open this address (for example a scheme no app declares), it resolves with `false` and doesn't reject. It can also be called when there is no activity.

## See also

- [`openurl`](../api/application/openurl-event.md), [`OpenURLEvent`](../api/open-url-event.md)
- [`openURL()`](../api/application/openurl.md): opening a link outward
- [Configuring the app](project-config.md): `urlSchemes` in `nacre.config.json`
- [`URL`](../api/url.md): taking an address apart
- [Handling activities and their lifecycle](activities.md): `activitycreate` and the activity's events
- [Handling the back button and the back gesture](back.md)
