---
type: reference
native: android.app.Application
status: partial
---

# `Application`

**`Application`** represents the running app. Its only instance is the global object **`application`**: the runtime creates it when the app's process starts, and it exists as long as the process does. You can use it anywhere in a script without creating it, and you can't create another one.

`application` handles things that span the whole app:

- **Activities coming and going**: it dispatches events when the system has created an activity and when it is about to destroy one, and `activities` lists the activities that exist now.
- **App information**: the package name, the version name, and the version code.
- **App-level events**: the app is opened by a link, the system asks the app to free memory, an exception isn't caught.
- **App-level capabilities**: asking the system to open a URL, and the entry points to local storage, files, accessibility services, and native modules.

The interface isn't on `application`; it's on the activity ([`Activity`](activity.md)). An activity is a window the system creates for the app, and JS can't create one itself. After the system has created an activity, `application` dispatches [`activitycreate`](application/activitycreate-event.md), and the code that builds the interface goes in the callback of that event. For how long the process and the activities each live, see [How the runtime works](how-it-works.md#activities-come-and-go).

App-level members don't go through an activity: when there is no activity at all, reading app information, calling `openURL()`, and receiving `trimmemory` all work as usual.

**Inheritance**: [`EventTarget`](event-target.md) → `Application`

To build the interface when an activity arrives and to handle foreground and background changes and memory warnings, see the guide [Handle activities and their lifecycle](../guides/activities.md). To handle links that open the app, see [Handle links that open the app](../guides/open-links.md). To handle errors in one place, see [Handle errors in one place](../guides/handle-errors.md).

## Constructor

It can't be created with `new`. `new Application()` throws `TypeError: Illegal constructor: Application is a singleton; use application`. Use the global `application` directly.

## Instance properties

Activities:

| Property | Description |
| --- | --- |
| [`activities`](application/activities.md) <small>read-only</small> | The activities that exist now |
| [`isForeground`](application/isforeground.md) <small>read-only</small> | Whether the app currently has a foreground activity |

App information. These three properties don't change while the app runs, so there is no change event:

| Property | Description |
| --- | --- |
| [`packageName`](application/packagename.md) <small>read-only</small> | The package name |
| [`versionName`](application/versionname.md) <small>read-only</small> | The version name shown to users |
| [`versionCode`](application/versioncode.md) <small>read-only</small> | The version code, an integer |

System settings:

| Property | Description |
| --- | --- |
| [`animatorDurationScale`](application/animatordurationscale.md) <small>read-only</small> | The system's animation duration scale |

Entry points to capabilities. What you read is always the same object:

| Property | Description |
| --- | --- |
| [`storage`](application/storage.md) <small>read-only</small> | Local storage |
| [`keyStore`](application/keystore.md) <small>read-only</small> | Hardware-backed key store (`AndroidKeyStore`) |
| [`fileSystem`](application/filesystem.md) <small>read-only</small> | Reading and writing files |
| [`accessibilityManager`](application/accessibilitymanager.md) <small>read-only</small> | Whether accessibility services such as screen readers are on |
| [`clipboardManager`](application/clipboardmanager.md) <small>read-only</small> | The system clipboard |
| [`contentResolver`](application/contentresolver.md) <small>read-only</small> | Reads and writes content by an address such as `content://…`: an image sent by the keyboard, a picked photo, an image saved to the gallery |
| [`biometricManager`](application/biometricmanager.md) <small>read-only</small> | Biometrics: whether the fingerprint, the face or the screen lock can be used to authenticate |
| [`locationManager`](application/locationmanager.md) <small>read-only</small> | Location |
| [`notificationManager`](application/notificationmanager.md) <small>read-only</small> | Local notifications |
| [`connectivityManager`](application/connectivitymanager.md) <small>read-only</small> | Network connectivity status and capabilities |
| [`nativeModules`](application/nativemodules.md) <small>read-only</small> | The app's own native modules and third-party ones |

## Instance methods

It also inherits [`addEventListener()`](event-target/addeventlistener.md), [`removeEventListener()`](event-target/removeeventlistener.md), and [`dispatchEvent()`](event-target/dispatchevent.md) from [`EventTarget`](event-target.md).

| Method | Description |
| --- | --- |
| [`openURL()`](application/openurl.md) | Hands a URL to the system to open |
| [`openSettings()`](application/opensettings.md) | Opens the system's app details settings page for this app |
| [`checkSelfPermission()`](application/checkselfpermission.md) | Whether the App has a permission right now |

## Events

Event names are all lowercase, with no separators.

Activities:

| Event | When it is dispatched |
| --- | --- |
| [`activitycreate`](application/activitycreate-event.md) | The system has created an activity and hasn't drawn the first frame yet. The interface code goes here |
| [`activitydestroy`](application/activitydestroy-event.md) | The system is about to destroy an activity |
| [`foreground`](application/foreground-event.md) | The app moved to the foreground (first visible activity) |
| [`background`](application/background-event.md) | The app moved to the background (last activity stopped, excluding configuration-change recreation) |

System notifications:

| Event | When it is dispatched |
| --- | --- |
| [`openurl`](application/openurl-event.md) | A link opened this app |
| [`trimmemory`](application/trimmemory-event.md) | The system asks the app to free memory |
| [`animatordurationscalechange`](application/animatordurationscalechange-event.md) | The user changed the system's animation duration scale |
| [`notificationclick`](application/notificationclick-event.md) | The user tapped one of the app's notifications, or a button on it, and it opened the app |
| [`notificationclose`](application/notificationclose-event.md) | The user swiped one of the app's notifications away |

Errors:

| Event | When it is dispatched |
| --- | --- |
| [`error`](application/error-event.md) | An exception wasn't caught |
| [`unhandledrejection`](application/unhandledrejection-event.md) | A `Promise` was rejected and has no handler attached |
| [`rejectionhandled`](application/rejectionhandled-event.md) | A `Promise` that got `unhandledrejection` had a handler attached later |

An activity's own events (foreground and background, back, configuration changes, window insets) are dispatched on the activity; see [`Activity`](activity.md#events).

`application` can also listen for and dispatch events you define yourself. The event name can be any string, as long as it isn't the same as one of the names above.

## Where activities come from

There are two ways to get an activity:

| Way | When it has a value |
| --- | --- |
| `e.activity` of the `activitycreate` event | While the event is dispatched |
| `application.activities` | When `activitycreate` is dispatched it already contains this activity. When the top level of `main.js` runs, it is an empty array |

So the entry point of the interface code is always `activitycreate`. After the process starts, the runtime first finishes running the whole of `main.js`, and only then does the system create the first activity. When an activity is about to be destroyed, `activitydestroy` is dispatched, and after it has been dispatched the activity is removed from `application.activities`.

How work is divided between `application` and an activity:

| | What it handles |
| --- | --- |
| `application` | The whole app: activities coming and going, app information, being opened by links, memory warnings, errors |
| An activity | One window: its content, foreground and background, back, configuration, window insets |

## When events are dispatched and whether they can be canceled

| Event | When the callback runs | `cancelable` |
| --- | --- | --- |
| `activitycreate`, `activitydestroy` | Immediately: at the moment the system has created the activity or is about to destroy it | `false` |
| System notifications such as `openurl` and `trimmemory` | A little after the thing happened, once the system has finished handling it | `false` |
| `error`, `unhandledrejection` | After an exception is thrown, or after a rejection nobody handles | `true`: `preventDefault()` stops the runtime from printing the default error log |
| `rejectionhandled` | After the code that attached the handler, and the microtasks after it, have run | `false` |

Calling `preventDefault()` on an event that can't be canceled has no effect and doesn't raise an error. For these events dispatched by the runtime, `target` is always `application`.

## An unhandled exception doesn't make the app quit

When an exception thrown in JS isn't caught by `try` / `catch`, the app doesn't quit. The piece of code that threw stops running and the rest carries on as usual: listeners are still there, timers still fire, and the interface can still be operated.

| Where the exception occurs | How the runtime handles it |
| --- | --- |
| The top level of `main.js`, a timer callback, an event listener callback (including the `activitycreate` callback and click callbacks) | It dispatches [`error`](application/error-event.md) on `application`. If no listener cancels it, the console prints an error log that starts with `Uncaught` |
| A `Promise` is rejected and has no handler attached. An exception thrown in an `async` function belongs to this kind | It dispatches [`unhandledrejection`](application/unhandledrejection-event.md) on `application`. If no listener cancels it, the console prints an error log that starts with `Uncaught (in promise)` |

- When an event listener throws, the other listeners of the same event still run, and the code that called `dispatchEvent()` doesn't receive the exception either.
- Calling `preventDefault()` in a listener of these two events cancels only the default log the runtime prints. The exception has already happened, and the interrupted code doesn't resume.

## Examples

### The starting point of every app

Print the app's information, and put an interface in once the system has created the activity.

```js
console.log('Package name', application.packageName);
console.log('Version', application.versionName, application.versionCode);
console.log('Number of activities', application.activities.length);

application.addEventListener('activitycreate', (e) => {
  const activity = e.activity;
  const hello = new TextView();
  hello.text = 'Hello';
  hello.textSize = 24;
  activity.contentView = hello;

  // The content fills the whole screen by default; move it down by the height of the status bar
  activity.addEventListener('windowinsetschange', () => {
    const insets = activity.windowInsets;
    if (insets === null) return;
    hello.paddingTop = insets.systemBars.top;
  });

  console.log('Activity created, number of activities', application.activities.length);
});
```

**Effect**

- The console first prints three lines. For an app whose `applicationId` in `nacre.config.json` is `com.example.shop` and that sets no version name or version code, it prints:
  - `Package name com.example.shop`
  - `Version 0.1.0 1`
  - `Number of activities 0`
- Then the console prints `Activity created, number of activities 1`, and `Hello` is shown at the top left of the screen, below the status bar.

## Corresponding Android API

`application` isn't a member-by-member mapping of `android.app.Application`. It puts app-level capabilities that are scattered across several places in Android on one object, and it doesn't need a `Context`.

| Java | JS |
| --- | --- |
| `Application.ActivityLifecycleCallbacks.onActivityPostCreated` | `application.addEventListener('activitycreate', …)` |
| `Application.ActivityLifecycleCallbacks.onActivityDestroyed` | `application.addEventListener('activitydestroy', …)` |
| `context.getPackageName()` | `application.packageName` |
| `packageManager.getPackageInfo(packageName, 0).versionName` | `application.versionName` |
| `packageManager.getPackageInfo(packageName, 0).getLongVersionCode()` | `application.versionCode` |
| `context.startActivity(new Intent(Intent.ACTION_VIEW, uri))` | `application.openURL(url)` |
| An activity's `getIntent().getData()`, `onNewIntent` | `application.addEventListener('openurl', …)` |
| `ComponentCallbacks2.onTrimMemory(level)` | `application.addEventListener('trimmemory', …)` |
| `Settings.Global.ANIMATOR_DURATION_SCALE` | `application.animatorDurationScale` |
| `context.getSharedPreferences(…)` | `application.storage` |
| `KeyStore.getInstance("AndroidKeyStore")` | `application.keyStore` |
| `context.getSystemService(AccessibilityManager.class)` | `application.accessibilityManager` |
| `context.getSystemService(ClipboardManager.class)` | `application.clipboardManager` |
| `context.getContentResolver()` | `application.contentResolver` |
| `context.getSystemService(BiometricManager.class)` | `application.biometricManager` |
| `context.getSystemService(LocationManager.class)` | `application.locationManager` |
| `context.getSystemService(NotificationManager.class)` | `application.notificationManager` |
| A `PendingIntent` from `Notification.Builder.setContentIntent` opening the activity | `application.addEventListener('notificationclick', …)` |
| `Notification.Builder.setDeleteIntent` | `application.addEventListener('notificationclose', …)` |
| `context.checkSelfPermission(permission)` | `application.checkSelfPermission(permission)` |

## See also

- [Handle activities and their lifecycle](../guides/activities.md): build the interface when an activity arrives; foreground and background, configuration changes, memory warnings
- [Handle links that open the app](../guides/open-links.md)
- [Request runtime permissions](../guides/permissions.md)
- [Handle errors in one place](../guides/handle-errors.md)
- [How the runtime works](how-it-works.md): how code runs, how activities come and go, when events are dispatched
- [`Activity`](activity.md): the activity, where the interface goes
- [`EventTarget`](event-target.md), [`Event`](event.md): the event model
