---
type: reference
native: android.app.Activity
status: partial
---

# `Activity`

**`Activity`** is an activity (Android's name for a page): a window the system creates for the app. The interface lives in the activity: write a view into its [`contentView`](activity/contentview.md), and that view and its whole subtree are shown in this window.

Activities are created and destroyed by the system; JS can't create one. When the system creates an activity, [`activitycreate`](application/activitycreate-event.md) is dispatched on [`application`](application.md), and the event carries the activity; when one is about to be destroyed, [`activitydestroy`](application/activitydestroy-event.md) is dispatched. The activities that currently exist are in [`application.activities`](application/activities.md).

An activity manages things that belong to one window: its content, whether it is in the foreground (the lifecycle), the back key, the configuration (screen size, dark mode, language), and the window insets (how much of each edge of the window the status bar, navigation bar, and keyboard take up).

**Inheritance**: [`EventTarget`](event-target.md) → `Activity`

To build the interface when an activity arrives and to react to foreground and background, see the guide [Handle activities and their lifecycle](../guides/activities.md). To handle back, see [Handle the back key and back gesture](../guides/back.md). To keep content clear of the status bar and navigation bar, see [Avoid the system bars and display cutout](../guides/window-insets.md).

## Constructor

Can't be created with `new`. `new Activity()` throws `TypeError: Illegal constructor: Activity is created by the system, not by new`. Get an activity from `e.activity` of `activitycreate` or from `application.activities`.

## Instance properties

Content:

| Property | Description |
| --- | --- |
| [`contentView`](activity/contentview.md) | The content of the activity, a view; `null` when there is no content |

Lifecycle:

| Property | Description |
| --- | --- |
| [`lifecycleState`](activity/lifecyclestate.md) <small>read-only</small> | The lifecycle state: `'created'`, `'started'`, `'resumed'`, `'destroyed'`, and so on |

Configuration:

| Property | Description |
| --- | --- |
| [`configuration`](activity/configuration.md) <small>read-only</small> | Screen orientation and size, density, font size, dark mode, language; a [`Configuration`](configuration.md) |
| [`viewConfiguration`](activity/viewconfiguration.md) <small>read-only</small> | The thresholds this activity uses to recognize touch gestures; a [`ViewConfiguration`](view-configuration.md) |

Back:

| Property | Description |
| --- | --- |
| [`handlesBack`](activity/handlesback.md) | Whether the back key and back gesture are handled by JS or left to the system; default `false` (left to the system) |

Window insets and keyboard:

| Property | Description |
| --- | --- |
| [`windowInsets`](activity/windowinsets.md) <small>read-only</small> | Window insets: how much of each edge of the window the status bar, navigation bar, cutout, and keyboard take up |
| [`softInputAdjust`](activity/softinputadjust.md) | Whether the system pushes the window when the keyboard appears |

Window:

| Property | Description |
| --- | --- |
| [`requestedOrientation`](activity/requestedorientation.md) | The screen orientation the activity wants; default `'unspecified'` (the system decides) |
| [`isSecure`](activity/issecure.md) | A secure window: black in screenshots, screen recordings and the recent apps screen; default `false` |
| [`screenBrightness`](activity/screenbrightness.md) | The screen brightness while the activity is in the foreground, 0–1; `null` follows the system |
| [`isInMultiWindowMode`](activity/isinmultiwindowmode.md) <small>read-only</small> | Whether the activity is in split screen (or another multi-window mode) |
| [`hasWindowFocus`](activity/haswindowfocus.md) <small>read-only</small> | Whether the window has input focus: `false` while the notification shade is pulled down |
| [`currentFocus`](activity/currentfocus.md) <small>read-only</small> | Currently focused JS view in this activity, or `null` |
| [`volumeControlStream`](activity/volumecontrolstream.md) | Which kind of sound the volume keys adjust while the activity is in the foreground; default `null` (the system decides) |
| [`recentsScreenshotEnabled`](activity/recentsscreenshotenabled.md) | Whether the recent apps screen shows a screenshot of the activity; default `true`. Only from Android 13 |
| [`windowInsetsController`](activity/windowinsetscontroller.md) <small>read-only</small> | Hides and shows the system bars and sets whether their icons are dark; a [`WindowInsetsController`](window-insets-controller.md) |

Autofill:

| Property | Description |
| --- | --- |
| [`autofillManager`](activity/autofillmanager.md) <small>read-only</small> | This activity's autofill: whether it is on, and telling the system that a fill was completed or abandoned; an [`AutofillManager`](autofill-manager.md) |

## Instance methods

| Method | Description |
| --- | --- |
| [`finish()`](activity/finish.md) | Closes the activity; the task stays in the recent apps |
| [`finishAndRemoveTask()`](activity/finishandremovetask.md) | Closes the activity and removes its task from the recent apps |
| [`moveTaskToBack()`](activity/movetasktoback.md) | Moves the activity's task to the background without closing the activity |
| [`reportFullyDrawn()`](activity/reportfullydrawn.md) | Tells the system that the activity's content is all drawn; the system uses it for startup time statistics |

Requesting runtime permissions:

| Method | Description |
| --- | --- |
| [`requestPermissions()`](activity/requestpermissions.md) | Asks the user for permissions with the system dialog |
| [`shouldShowRequestPermissionRationale()`](activity/shouldshowrequestpermissionrationale.md) | Whether the system suggests explaining to the user first why the permission is needed |

Picking photos and videos:

| Method | Description |
| --- | --- |
| [`pickVisualMedia()`](activity/pickvisualmedia.md) | Opens the system's photo picker so the user can pick photos or videos, with no permission needed |
| [`takePicture()`](activity/takepicture.md) | Opens the system camera to take a photo into an app sandbox file |

Sharing:

| Method | Description |
| --- | --- |
| [`canShare()`](activity/canshare.md) | Checks whether text, a URL, or sandbox files can be shared without opening the chooser |
| [`share()`](activity/share.md) | Opens the system share sheet for text, a URL, or local sandbox files |

Inherits [`addEventListener()`](event-target/addeventlistener.md), [`removeEventListener()`](event-target/removeeventlistener.md), and [`dispatchEvent()`](event-target/dispatchevent.md) from [`EventTarget`](event-target.md).

## Events

Event names are all lowercase, with no separators. Subscribe to events on an activity in the callback of `activitycreate`: events that happened before you subscribed are not replayed.

Lifecycle:

| Event | When it is dispatched |
| --- | --- |
| [`start`](activity/start-event.md) | The activity became visible |
| [`resume`](activity/resume-event.md) | The activity came to the foreground and receives user input |
| [`pause`](activity/pause-event.md) | The activity left the foreground |
| [`stop`](activity/stop-event.md) | The activity is no longer visible |

Back (dispatched only when [`handlesBack`](activity/handlesback.md) is `true`):

| Event | When it is dispatched |
| --- | --- |
| [`backstart`](activity/backstart-event.md) | The back gesture started, or the back key was pressed |
| [`backprogress`](activity/backprogress-event.md) | The back gesture is in progress and the finger moves |
| [`back`](activity/back-event.md) | The back completed: the gesture was swiped through and released, or the back key was pressed |
| [`backcancel`](activity/backcancel-event.md) | The back gesture was abandoned: swiped back to the edge and released |

Configuration:

| Event | When it is dispatched |
| --- | --- |
| [`configurationchange`](activity/configurationchange-event.md) | The configuration of the activity changed: screen rotation, split screen, dark mode switch, font size change, language change |

Window insets:

| Event | When it is dispatched |
| --- | --- |
| [`windowinsetschange`](activity/windowinsetschange-event.md) | The window insets changed |
| [`windowinsetsanimationprepare`](activity/windowinsetsanimationprepare-event.md) | An animation of the window insets is about to start, for example the keyboard is about to appear |
| [`windowinsetsanimationstart`](activity/windowinsetsanimationstart-event.md) | An animation of the window insets started |
| [`windowinsetsanimationprogress`](activity/windowinsetsanimationprogress-event.md) | Every frame while the animation runs |
| [`windowinsetsanimationend`](activity/windowinsetsanimationend-event.md) | An animation of the window insets ended |

Window:

| Event | When it is dispatched |
| --- | --- |
| [`multiwindowmodechange`](activity/multiwindowmodechange-event.md) | The activity entered or left split screen (multi-window mode) |
| [`focus`](activity/focus-event.md) | The window got input focus, for example the notification shade was closed |
| [`blur`](activity/blur-event.md) | The window lost input focus, for example the notification shade was pulled down |
| [`screenshot`](activity/screenshot-event.md) | The user took a screenshot while the activity was showing. Android 14 and later only; needs a permission |

`focus` and `blur` on the activity are about the whole window; they are different events from [`focus`](view/focus-event.md) and [`blur`](view/blur-event.md) on views.

An activity being created, being destroyed, or being opened by a link is not dispatched on the activity but on `application`: [`activitycreate`](application/activitycreate-event.md), [`activitydestroy`](application/activitydestroy-event.md), [`openurl`](application/openurl-event.md). Subscribing to `create`, `destroy`, or `openurl` on an activity doesn't raise an error; they are custom events, and the runtime never dispatches them.

An activity can also listen for and dispatch events you define yourself. The event name can be any string, as long as it isn't one of the above.

## When events are dispatched and whether they can be canceled

| Event | When the callback runs | `cancelable` |
| --- | --- | --- |
| Lifecycle, back, `configurationchange`, `multiwindowmodechange`, `focus`, `blur`, `screenshot` | A little after the thing happened, once the system has finished handling it | `false` |
| `windowinsetschange` and the four window insets animation events | Immediately: at the moment the system dispatches the insets and lays out this frame. Changes the callback makes to the interface take effect in this frame | `false` |

Calling `preventDefault()` on an event that can't be canceled has no effect and raises no error. For these events dispatched by the runtime, `target` is always the activity.

## After the activity is destroyed

After the activity is destroyed (once `activitydestroy` has been dispatched), JS may still hold it. Then:

| Member | What happens |
| --- | --- |
| `contentView` | Reads `null`. The original content becomes a free view again; the tree in JS doesn't change, and it can be put in another activity. Writing a view throws `InvalidStateError`; writing `null` does nothing |
| `lifecycleState` | `'destroyed'` |
| `windowInsets` | `null` |
| `configuration`, `viewConfiguration` | The value at the moment of destruction; each read is still a fresh copy |
| `handlesBack`, `softInputAdjust` | Still readable and writable, but no longer have any effect |
| `requestedOrientation`, `isSecure`, `screenBrightness`, `isInMultiWindowMode`, `volumeControlStream`, `recentsScreenshotEnabled` | Read the value at the moment of destruction. The writable ones can still be read and written, but no longer have any effect |
| `hasWindowFocus` | `false` |
| `windowInsetsController` | Still the same object. Its `systemBarsBehavior` and `systemBarsAppearance` can still be read and written, but no longer have any effect; `hide()` and `show()` throw `InvalidStateError` |
| `autofillManager` | Still the same object. Its `isEnabled`, `hasEnabledAutofillServices`, and `isAutofillSupported` read the values at the moment of destruction; `commit()`, `cancel()`, and `requestAutofill()` throw `InvalidStateError` |
| `finish()`, `finishAndRemoveTask()`, `moveTaskToBack()`, `reportFullyDrawn()` | Throw `InvalidStateError` |
| `requestPermissions()`, `shouldShowRequestPermissionRationale()` | Throw `InvalidStateError`. A request still waiting for the user's answer when the activity is destroyed rejects its `Promise` with `AbortError` |
| `pickVisualMedia()` | Throws `InvalidStateError`. A photo picker still open when the activity is destroyed rejects its `Promise` with `AbortError` |
| `takePicture()` | Throws `InvalidStateError`. A camera capture still open when the activity is destroyed rejects its `Promise` with `AbortError` |
| `canShare()`, `share()` | `canShare()` returns `false`; `share()` rejects with `InvalidStateError`; a share sheet still open when the activity is destroyed rejects its `Promise` with `AbortError` |
| Events | Subscribing again raises no error, and the runtime never dispatches them again. Events you `dispatchEvent()` yourself work as usual |

## Examples

### Build the interface and react to foreground and background

```js
application.addEventListener('activitycreate', (e) => {
  const activity = e.activity;

  const label = new TextView();
  label.text = 'Hello';
  label.textSize = 24;
  activity.contentView = label;

  activity.addEventListener('windowinsetschange', () => {
    const insets = activity.windowInsets;
    if (insets === null) return;
    label.paddingTop = insets.systemBars.top;
  });

  activity.addEventListener('resume', () => console.log('In the foreground', activity.lifecycleState));
  activity.addEventListener('stop', () => console.log('No longer visible', activity.lifecycleState));
});
```

**Effect**

- `Hello` is shown at the top left of the screen, below the status bar, and the console prints `In the foreground resumed`.
- When the user switches to another app, it prints `No longer visible created`.

## Corresponding Android API

JS doesn't subclass activities: callbacks you override in Java are events here, and what you do in `onCreate()` in Java you do here in the `activitycreate` of `application`.

| Java | JS |
| --- | --- |
| `setContentView(view)` | `activity.contentView = view` |
| `getLifecycle().getCurrentState()` | `activity.lifecycleState` |
| `onStart()`, `onResume()`, `onPause()`, `onStop()` | `start`, `resume`, `pause`, `stop` events |
| `getOnBackPressedDispatcher().addCallback(callback)`, `callback.setEnabled(…)` | `activity.handlesBack` |
| `handleOnBackStarted`, `handleOnBackProgressed`, `handleOnBackPressed`, `handleOnBackCancelled` of `OnBackPressedCallback` | `backstart`, `backprogress`, `back`, `backcancel` events |
| `getResources().getConfiguration()` | `activity.configuration` |
| `onConfigurationChanged(newConfig)` | `configurationchange` event |
| `ViewConfiguration.get(activity)` | `activity.viewConfiguration` |
| `getWindow().getDecorView().getRootWindowInsets()` | `activity.windowInsets` |
| `getWindow().setSoftInputMode(…)` | `activity.softInputAdjust` |
| `setRequestedOrientation(…)`, `getRequestedOrientation()` | `activity.requestedOrientation` |
| `getWindow().addFlags(FLAG_SECURE)`, `clearFlags(FLAG_SECURE)` | `activity.isSecure` |
| `getWindow().getAttributes().screenBrightness`, then `setAttributes(attrs)` | `activity.screenBrightness` |
| `isInMultiWindowMode()` | `activity.isInMultiWindowMode` |
| `onMultiWindowModeChanged(…)` | `multiwindowmodechange` event |
| `getWindow().getInsetsController()` | `activity.windowInsetsController` |
| `hasWindowFocus()` | `activity.hasWindowFocus` |
| `onWindowFocusChanged(hasFocus)` | `focus`, `blur` events |
| `setVolumeControlStream(…)`, `getVolumeControlStream()` | `activity.volumeControlStream` |
| `setRecentsScreenshotEnabled(…)` | `activity.recentsScreenshotEnabled` |
| `reportFullyDrawn()` | `activity.reportFullyDrawn()` |
| `finish()`, `finishAndRemoveTask()`, `moveTaskToBack(nonRoot)` | `activity.finish()`, `activity.finishAndRemoveTask()`, `activity.moveTaskToBack({ nonRoot })` |
| `requestPermissions(permissions, requestCode)` and `onRequestPermissionsResult(…)` | `await activity.requestPermissions(permissions)` |
| `shouldShowRequestPermissionRationale(permission)` | `activity.shouldShowRequestPermissionRationale(permission)` |
| `registerForActivityResult(new PickVisualMedia(), callback)`, then `launcher.launch(request)` | `await activity.pickVisualMedia(options)` |
| `registerForActivityResult(new TakePicture(), callback)` and `FileProvider` | `await activity.takePicture(options)` |
| `Intent.createChooser(sendIntent, title, intentSender)` and `FileProvider` | `activity.canShare(options)`, `await activity.share(options)` |
| `getSystemService(AutofillManager.class)` | `activity.autofillManager` |
| `registerScreenCaptureCallback(executor, callback)`, `unregisterScreenCaptureCallback(callback)` | `screenshot` event |
| `onCreate()`, `onDestroy()` | `activitycreate`, `activitydestroy` events on `application` |

## See also

- [Handle activities and their lifecycle](../guides/activities.md)
- [Handle the back key and back gesture](../guides/back.md)
- [Avoid the system bars and display cutout](../guides/window-insets.md)
- [Request runtime permissions](../guides/permissions.md)
- [Letting the user pick photos, saving images to the gallery](../guides/photos.md)
- [`Application`](application.md)
- [`WindowInsetsController`](window-insets-controller.md): hiding and showing the system bars
- [`AutofillManager`](autofill-manager.md): autofill
- [How the runtime works](how-it-works.md#activities-come-and-go)
- [`EventTarget`](event-target.md), [`Event`](event.md): the event model
