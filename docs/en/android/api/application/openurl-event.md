---
type: reference
native: "androidx.activity.ComponentActivity#addOnNewIntentListener"
---

# `Application`: `openurl` event

The **`openurl`** event is dispatched when a link opens this app.

## Syntax

```
application.addEventListener('openurl', (event) => { })
```

## Event object

[`OpenURLEvent`](../open-url-event.md):

| Field | Type | Meaning |
| --- | --- | --- |
| [`url`](../open-url-event/url.md) | string | The complete URL the system gave, unchanged |
| [`activity`](../open-url-event/activity.md) | [`Activity`](../activity.md) | The activity that received this link |

`target` is `application`. `cancelable` is `false`.

## When it is dispatched

The links that can open this app are URLs with a custom scheme, such as `myapp://orders/42`. The scheme name (`myapp`) is declared in `urlSchemes` in the project's `nacre.config.json`; see [Configure the app](../../guides/project-config.md).

| The app's situation at the time | The order of dispatch |
| --- | --- |
| There is an activity | The link is handed to the activity that is already there, and no new activity is created. When the app is in the foreground, `pause` and `resume` are dispatched on the activity in turn, with `openurl` between them |
| The process is there, but there is no activity at all | The system creates a new activity: [`activitycreate`](activitycreate-event.md) is dispatched first, then `openurl`, then the new activity's `start` and `resume` |
| The process isn't there | The system first starts the process and runs `main.js`, then creates a new activity and dispatches `openurl` as in the previous row |

The first two rows have been verified on a Pixel 6 (Android 17).

- It is dispatched only once for each link.
- The callback runs a little after the thing happened, and a listener registered in the callback of `activitycreate` also receives the link that the new activity came with.
- **If there is no listener on `application` when the link arrives, the link is lost**, and the event isn't replayed. So register the listener at the top level of `main.js`, or at the latest in the callback of `activitycreate`.
- When the user returns to the app from the home screen without a link, it isn't dispatched.
- When the system rebuilds an activity (for example, coming back from recent tasks after the process was ended), the activity still carries the original link; this doesn't count as being opened this time, and it isn't dispatched.
- From Android 17, when the app is updated while in the foreground, the system brings the activity back up with the link that originally opened it, and this time it isn't dispatched. Verified on a Pixel 6 (Android 17) by reinstalling with adb.
- Listening for `openurl` on an activity doesn't raise an error, but it is a custom event there and is never dispatched. Listen only on `application`.

> **Note**: The URL is external input. Any app can build a URL starting with `myapp://` to open this app, and the runtime doesn't check the contents of the URL. Operations such as transferring money, changing settings, and logging in must not be carried out on the strength of the parameters in the URL alone; see the guide [Handle links that open the app](../../guides/open-links.md).

## Examples

```js
application.addEventListener('openurl', (e) => {
  const url = new URL(e.url);
  console.log('Opened', url.protocol, url.hostname, url.pathname, url.searchParams.get('ref'));
});
```

**Effect**: When the app is opened by `myapp://orders/42?ref=mail`, the console prints `Opened myapp: orders /42 mail`.

You don't need another app to try it. For an app whose package name is `com.example.shop`, run this on your computer:

```bash
adb shell am start -n com.example.shop/nacre.app.MainActivity -a android.intent.action.VIEW -d 'myapp://orders/42?ref=mail'
```

## Corresponding Android API

| Java | JS |
| --- | --- |
| `getIntent().getData()` when the activity is created | `openurl`, dispatched after `activitycreate` |
| `intent.getData()` in `onNewIntent(intent)` | `openurl` |
| The `<intent-filter>` with `ACTION_VIEW` and `<data android:scheme>` in the manifest | `urlSchemes` in `nacre.config.json` |
| `intent.getData().toString()` | `e.url` |

## See also

- [Handle links that open the app](../../guides/open-links.md)
- [`OpenURLEvent`](../open-url-event.md)
- [`openURL()`](openurl.md): the other way round, opening a URL from this app
- [`URL`](../url.md): taking a URL apart
