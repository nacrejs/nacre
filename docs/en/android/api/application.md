---
type: reference
native: android.app.Application
status: partial
---

# `Application`

**`Application`** represents the running Android app. Its sole instance is the global **`application`** object, created when the app process starts and kept alive for the lifetime of the process.

`application` owns app-wide concerns:

- **Activity lifecycle and foreground state**: `activitycreate`, `activitydestroy`, `foreground`, and `background` events, plus `activities` and `isForeground`.
- **App metadata**: `packageName`, `versionName`, and `versionCode`.
- **App-wide capabilities**: `openURL()`, `openSettings()`, `checkSelfPermission()`, and entry points for networking, storage, filesystem, location, notifications, clipboard, biometrics, accessibility, and native modules.
- **App-wide events**: `openurl`, `trimmemory`, `animatordurationscalechange`, `notificationclick`, `notificationclose`, `error`, `unhandledrejection`, and `rejectionhandled`.

UI lives on [`Activity`](activity.md) windows rather than `application`. See [Handling activities and their lifecycle](../guides/activities.md), [Handling links that open the app](../guides/open-links.md), and [Handling errors globally](../guides/handle-errors.md).

**Inheritance**: [`EventTarget`](event-target.md) → `Application`

## Constructor

Cannot be constructed with `new`. `new Application()` throws `TypeError`; use the global `application` object directly.

## Instance properties

| Property | Description |
| --- | --- |
| `activities` <small>read-only</small> | Read-only array of currently existing [`Activity`](activity.md) instances |
| `isForeground` <small>read-only</small> | Whether the app is currently in the foreground (`true` while at least one activity is visible) |
| `packageName` <small>read-only</small> | App package name (`applicationId`) |
| `versionName` <small>read-only</small> | User-facing version string, or `null` if unset |
| `versionCode` <small>read-only</small> | Integer version code |
| `animatorDurationScale` <small>read-only</small> | System animator duration scale factor |
| `accessibilityManager` <small>read-only</small> | [`AccessibilityManager`](accessibility-manager.md) instance |
| `biometricManager` <small>read-only</small> | [`BiometricManager`](biometric-manager.md) instance |
| `clipboardManager` <small>read-only</small> | [`ClipboardManager`](clipboard-manager.md) instance |
| `connectivityManager` <small>read-only</small> | [`ConnectivityManager`](connectivity-manager.md) instance |
| `contentResolver` <small>read-only</small> | [`ContentResolver`](content-resolver.md) instance |
| `fileSystem` <small>read-only</small> | [`FileSystem`](file-system.md) instance |
| `keyStore` <small>read-only</small> | [`KeyStore`](key-store.md) instance |
| `locationManager` <small>read-only</small> | [`LocationManager`](location-manager.md) instance |
| `nativeModules` <small>read-only</small> | [`NativeModules`](native-modules.md) registry |
| `notificationManager` <small>read-only</small> | [`NotificationManager`](notification-manager.md) instance |
| `storage` <small>read-only</small> | [`SharedPreferences`](shared-preferences.md) local key-value store |

## Instance methods

Also inherits `addEventListener()`, `removeEventListener()`, and `dispatchEvent()` from [`EventTarget`](event-target.md).

| Method | Description |
| --- | --- |
| `openURL(url)` | Hands `url` to the system (`Intent.ACTION_VIEW`), returning `Promise<boolean>`; resolves to `false` if no app handles it or access is denied; throws `TypeError` when called with no arguments |
| `openSettings()` | Opens the system App Info settings page for this app, returning `Promise<boolean>` |
| `checkSelfPermission(permission)` | Checks whether a permission is held (`'granted'` or `'denied'`); throws `TypeError` if omitted or empty string |

## Events

| Event | Event class | When it is dispatched |
| --- | --- | --- |
| `activitycreate` | [`ActivityEvent`](activity-event.md) | A new activity has been created before its first frame; build UI here |
| `activitydestroy` | [`ActivityEvent`](activity-event.md) | An activity is about to be destroyed; removed from `activities` afterward |
| `foreground` | [`Event`](event.md) | The app enters the foreground |
| `background` | [`Event`](event.md) | The app moves to the background |
| `openurl` | [`OpenURLEvent`](open-url-event.md) | A link opened the app |
| `trimmemory` | [`TrimMemoryEvent`](trim-memory-event.md) | The system requests the app to trim memory |
| `animatordurationscalechange` | [`Event`](event.md) | The system animator duration scale changed |
| `notificationclick` | [`NotificationEvent`](notification-event.md) | The user tapped a notification or notification action from this app |
| `notificationclose` | [`NotificationEvent`](notification-event.md) | The user dismissed a notification from this app |
| `error` | [`ErrorEvent`](error-event.md) | An uncaught exception occurred (`cancelable: true`; `preventDefault()` suppresses default logging) |
| `unhandledrejection` | [`PromiseRejectionEvent`](promise-rejection-event.md) | An unhandled `Promise` rejection occurred (`cancelable: true`) |
| `rejectionhandled` | [`PromiseRejectionEvent`](promise-rejection-event.md) | A handler was later attached to a `Promise` previously reported via `unhandledrejection` |

## Example

```js
console.log('package:', application.packageName, application.versionName, application.versionCode);

application.addEventListener('activitycreate', (e) => {
  const activity = e.activity;
  const label = new TextView(activity);
  label.text = 'Hello Nacre';
  label.setTextSize(0, Math.round(20 * activity.density));
  activity.setContentView(label);

  label.addEventListener('insetschange', (ev) => {
    const bars = ev.insets.getInsets(WindowInsetsType.systemBars());
    label.setPadding(bars.left, bars.top, bars.right, bars.bottom);
  });
});
```

## Corresponding Android API

`application` combines `android.app.Application`, `Application.ActivityLifecycleCallbacks`, `ComponentCallbacks2`, and system services accessed through `Context.getSystemService()`.

## See also

- [`Activity`](activity.md): activity windows
- [`ActivityEvent`](activity-event.md), [`OpenURLEvent`](open-url-event.md), [`TrimMemoryEvent`](trim-memory-event.md)
- [Handling activities and their lifecycle](../guides/activities.md)
- [Handling links that open the app](../guides/open-links.md)
- [Handling errors globally](../guides/handle-errors.md)
