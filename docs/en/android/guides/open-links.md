# Handling links that open the app

This guide explains how to receive deep links targeting your app and route to the appropriate screen using the `openurl` event on [`application`](../api/application.md) and [`OpenURLEvent`](../api/open-url-event.md).

Links that open your app use custom URL schemes such as `myapp://orders/42`, where `myapp` is declared in your project configuration.

## Recommended practices

- **Register the listener at top level in `main.js` on `application`.** If no listener is attached when a link arrives, the link is lost and not replayed. `openurl` never dispatches on an `Activity`.
- **Build the base UI synchronously in `activitycreate`, and perform navigation in `openurl`.** When a link launches a new activity, `openurl` is queued after that activity's `activitycreate`, so the base UI is already in place.
- **Use `e.activity` to locate the target window.** It identifies the activity that received the link.
- **Treat incoming URLs as untrusted input.** Any app can launch yours with an arbitrary `myapp://` URL. Navigating to a screen is fine, but sensitive actions (transfers, settings changes, sign-in) should require explicit confirmation in UI.

## First link

Declare your custom scheme in `nacre.config.json`:

```json
{ "urlSchemes": ["myapp"] }
```

Scheme names must start with a lowercase letter followed by lowercase letters, digits, `+`, `-`, or `.` (without `://`). Standard schemes such as `http` or `https` cannot be declared here. After changing `urlSchemes`, regenerate and reinstall the native project; see [Configuring the app](project-config.md).

Then listen to `openurl` at top level in `main.js` and parse `e.url` with [`URL`](../api/url.md):

```js
application.addEventListener('openurl', (e) => {
  const url = new URL(e.url);
  console.log('opened', url.protocol, url.hostname, url.pathname, url.searchParams.get('ref'));
});
```

**Effect**: Opening `myapp://orders/42?ref=mail` logs `opened myapp: orders /42 mail`.

You can test deep links from a computer with `adb`:

```bash
adb shell am start -a android.intent.action.VIEW -d 'myapp://orders/42?ref=mail'
```

### When `openurl` fires

| App state | What happens |
| --- | --- |
| Activity exists | Delivered to the existing activity without creating a new one |
| Process alive, no activity | System creates a new activity, dispatching `activitycreate`, then `openurl`, then `start` and `resume` |
| Process not running | System starts the process, runs `main.js`, creates an activity, and dispatches `activitycreate` followed by `openurl` |

Each link dispatches `openurl` once. Returning from the launcher or Recents without a URL does not dispatch it.

## Routing to a view

Track each activity's root container in a `WeakMap` and push an overlay view when `myapp://orders/…` arrives:

```js
/** @type {WeakMap<Activity, FrameLayout>} */
const roots = new WeakMap();

application.addEventListener('activitycreate', (e) => {
  const activity = e.activity;
  const dp = (n) => Math.round(n * activity.density);
  const root = new FrameLayout(activity);
  const home = new TextView(activity);
  home.text = 'Home';
  home.setPadding(dp(24), dp(80), dp(24), 0);
  root.addView(home);
  activity.setContentView(root);
  roots.set(activity, root);
});

application.addEventListener('openurl', (e) => {
  const root = roots.get(e.activity);
  if (root === undefined) return;
  const url = new URL(e.url);
  if (url.hostname !== 'orders') return;   // Ignore unrecognized hosts

  const dp = (n) => Math.round(n * e.activity.density);
  const page = new TextView(e.activity);
  page.text = 'Order ' + url.pathname.slice(1);
  page.setPadding(dp(24), dp(80), dp(24), 0);
  page.background = new ColorDrawable(Color.WHITE);
  root.addView(page, new FrameLayoutParams(LayoutParams.MATCH_PARENT, LayoutParams.MATCH_PARENT));
  e.activity.handlesBack = true;
});
```

**Effect**

- Opening `myapp://orders/42` covers Home with a view showing `Order 42`. Even when launched cold with no activity, Home is created first and the order view is layered on top.
- Opening `myapp://settings` is ignored.

Using `WeakMap` keyed by `Activity` ensures destroyed activities are not retained in memory.

## Simulating a link in tests

Construct an [`OpenURLEvent`](../api/open-url-event.md) and dispatch it on `application` (`activity` is required):

```js
application.addEventListener('activitycreate', (e) => {
  application.dispatchEvent(new OpenURLEvent('openurl', {
    url: 'myapp://orders/42',
    activity: e.activity,
  }));
});
```

**Effect**: Your `openurl` listener runs with `e.url === 'myapp://orders/42'` and `e.activity` set to the activity, with no system side effects. Omitting `activity` or passing a non-`Activity` throws `TypeError`.

## Opening external URLs from the app

To ask Android to open a link in a browser or another app, call [`application.openURL()`](../api/application.md#instance-methods):

```js
const opened = await application.openURL('https://example.com');
console.log(opened);
```

**Result**: Resolves to `true` when an app handles the URL, or `false` when no app can handle the scheme or access is denied (never rejects for unresolvable URLs). Works even when no activity exists.

## See also

- [`Application`](../api/application.md): `openurl` and `openURL()`
- [`OpenURLEvent`](../api/open-url-event.md)
- [Configuring the app](project-config.md): `urlSchemes` in `nacre.config.json`
- [`URL`](../api/url.md): parsing URLs
- [Handling activities and their lifecycle](activities.md)
- [Handling Back and back gestures](back.md)
