---
type: reference
native: android.app.Activity
status: partial
---

# `Activity`

**`Activity`** represents a window created by Android for your app. Constructing views (`new View(activity)`) requires passing an `Activity`, and calling [`setContentView(view)`](#instance-methods) attaches the root view to display in that window.

Activities are created and destroyed by the system and cannot be constructed with `new`. When an activity is created, [`application`](application.md) dispatches [`activitycreate`](application.md#events); when it is destroyed, [`application`](application.md) dispatches [`activitydestroy`](application.md#events). Active instances are listed in `application.activities`.

**Inheritance**: [`EventTarget`](event-target.md) → `Activity`

See [Handling activities and their lifecycle](../guides/activities.md), [Handling Back and back gestures](../guides/back.md), and [Avoiding system bars and cutouts](../guides/window-insets.md).

## Constructor

Cannot be constructed with `new`. `new Activity()` throws `TypeError`. Obtain an instance from `activitycreate`'s `e.activity` or `application.activities`.

## Instance properties

| Property | Description |
| --- | --- |
| `density` <small>read-only</small> | Logical screen density multiplier (how many native `px` equal 1 dp); matches `configuration.density` |
| `lifecycleState` <small>read-only</small> | Lifecycle state: `'initialized'`, `'created'`, `'started'`, `'resumed'`, or `'destroyed'` |
| `configuration` <small>read-only</small> | Configuration snapshot object with `orientation` (`'portrait' \| 'landscape' \| null`), `screenWidthDp`, `screenHeightDp`, `smallestScreenWidthDp`, `density`, `fontScale`, `isNightModeActive`, `locales`, and `layoutDirection` (`'ltr' \| 'rtl'`) |
| `currentFocus` <small>read-only</small> | Currently focused [`View`](view.md) inside this activity, or `null` |
| `handlesBack` | Whether JS handles Back button presses and back gestures; defaults to `false` (handled by the system) |
| `softInputAdjust` | Window adjustment mode when the soft keyboard appears: `'unspecified'` (default), `'resize'`, `'pan'`, or `'nothing'`; invalid writes warn and leave the value unchanged |
| `windowInsetsController` <small>read-only</small> | [`WindowInsetsController`](window-insets-controller.md) instance, or `null` |
| `requestedOrientation` | Requested screen orientation (such as `'unspecified'`, `'portrait'`, `'landscape'`, `'sensorPortrait'`, 16 values total); invalid writes warn and keep the previous value |
| `isSecure` | Whether the window is marked secure (`FLAG_SECURE`: black in screenshots, screen recordings, and Recents), default `false` |
| `screenBrightness` | Screen brightness while in the foreground (`0` to `1`), or `null` to follow system (default); setting `null` or `undefined` restores system control, out-of-range throws `RangeError`, non-numbers throw `TypeError` |
| `isInMultiWindowMode` <small>read-only</small> | Whether the activity is currently in split-screen or another multi-window mode |
| `hasWindowFocus` <small>read-only</small> | Whether the window currently has input focus (`false` while notification shade or permission dialogs are open) |
| `volumeControlStream` | Audio stream controlled by volume keys while active (`'voiceCall'`, `'system'`, `'ring'`, `'music'`, `'alarm'`, `'notification'`, `'dtmf'`, `'accessibility'`, `'assistant'`), or `null` (default) |
| `recentsScreenshotEnabled` | Whether screenshots are allowed in Recents (Android 13+); default `true` |
| `autofillManager` <small>read-only</small> | [`AutofillManager`](autofill-manager.md) instance for this activity |

## Instance methods

Also inherits `addEventListener()`, `removeEventListener()`, and `dispatchEvent()` from [`EventTarget`](event-target.md).

| Method | Description |
| --- | --- |
| `setContentView(view)` | Sets the root view displayed in the activity window |
| `showSoftInput(view)` | Requests to show the soft keyboard for `view`; returns `boolean` |
| `hideSoftInput(view?)` | Hides the soft keyboard (optionally targeting `view` or `null`); returns `boolean` |
| `finish()` | Closes the activity; throws `InvalidStateError` if already destroyed |
| `finishAndRemoveTask()` | Closes the activity and removes its task from Recents |
| `moveTaskToBack(options?)` | Moves the task to the background (optional `{ nonRoot?: boolean }`); non-object throws `TypeError`, destroyed activity throws `InvalidStateError` |
| `reportFullyDrawn()` | Reports that initial rendering is complete; throws `InvalidStateError` if destroyed |
| `requestPermissions(permissions)` | Shows the system permission dialog for an `Iterable<string>`, returning `Promise<Record<string, 'granted' \| 'denied'>>`; undeclared permissions throw `TypeError`, empty arrays throw `RangeError`, concurrent or post-destroy calls throw `InvalidStateError` |
| `shouldShowRequestPermissionRationale(permission)` | Returns whether to show rationale before requesting `permission`; missing/empty argument throws `TypeError`, destroyed activity throws `InvalidStateError` |
| `pickVisualMedia(options?)` | Opens the system photo picker and resolves to `string[]` URIs |
| `takePicture(options?)` | Launches the camera app and resolves to a file path or `null` |
| `canShare(options)` | Checks whether share options are valid and shareable |
| `share(options)` | Opens the system share sheet and resolves to `ShareResult` |

## Events

| Event | Event class | When it is dispatched |
| --- | --- | --- |
| `start` | [`Event`](event.md) | Activity becomes visible |
| `resume` | [`Event`](event.md) | Activity enters the foreground and accepts interaction |
| `pause` | [`Event`](event.md) | Activity leaves the foreground |
| `stop` | [`Event`](event.md) | Activity is no longer visible |
| `backstart` | [`BackEvent`](back-event.md) | When `handlesBack` is `true`, back gesture starts or Back key is pressed (Android 14+) |
| `backprogress` | [`BackEvent`](back-event.md) | When `handlesBack` is `true`, finger moves during a back gesture (Android 14+) |
| `back` | [`Event`](event.md) | When `handlesBack` is `true`, back navigation completes |
| `backcancel` | [`Event`](event.md) | When `handlesBack` is `true`, back gesture is canceled (Android 14+) |
| `configurationchange` | [`Event`](event.md) | Orientation, dark mode, font scale, locale, or size configuration changes |
| `multiwindowmodechange` | [`Event`](event.md) | Enters or exits multi-window mode |
| `focus` | [`Event`](event.md) | Activity window gains focus |
| `blur` | [`Event`](event.md) | Activity window loses focus |
| `screenshot` | [`Event`](event.md) | User takes a screenshot while visible (Android 14+) |
| `windowinsetsanimationprepare` | [`WindowInsetsAnimationEvent`](window-insets-animation-event.md) | Window insets animation is preparing to start |
| `windowinsetsanimationstart` | [`WindowInsetsAnimationEvent`](window-insets-animation-event.md) | Window insets animation starts |
| `windowinsetsanimationprogress` | [`WindowInsetsAnimationProgressEvent`](window-insets-animation-progress-event.md) | Each frame of a running window insets animation |
| `windowinsetsanimationend` | [`WindowInsetsAnimationEvent`](window-insets-animation-event.md) | Window insets animation ends |

Note: Window insets changes (`insetschange` event and `rootWindowInsets` property) live on [`View`](view.md) (see [Avoiding system bars and cutouts](../guides/window-insets.md)).

## Example

```js
application.addEventListener('activitycreate', (e) => {
  const activity = e.activity;
  const root = new FrameLayout(activity);
  const label = new TextView(activity);
  label.text = 'Density: ' + activity.density;
  label.setTextSize(0, Math.round(18 * activity.density));
  root.addView(label);
  activity.setContentView(root);

  root.addEventListener('insetschange', (ev) => {
    const bars = ev.insets.getInsets(WindowInsetsType.systemBars());
    root.setPadding(bars.left, bars.top, bars.right, bars.bottom);
  });

  activity.addEventListener('resume', () => console.log('resumed'));
  activity.addEventListener('pause', () => console.log('paused'));
});
```

## Corresponding Android API

`android.app.Activity` and `androidx.activity.ComponentActivity`.

## See also

- [`Application`](application.md)
- [`WindowInsetsController`](window-insets-controller.md)
- [`WindowInsetsAnimation`](window-insets-animation.md)
- [Handling activities and their lifecycle](../guides/activities.md)
- [Handling Back and back gestures](../guides/back.md)
- [Avoiding system bars and cutouts](../guides/window-insets.md)
