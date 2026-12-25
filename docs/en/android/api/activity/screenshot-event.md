---
type: reference
native: "android.app.Activity#registerScreenCaptureCallback"
---

# `Activity`: `screenshot` event

The **`screenshot`** event is dispatched when the user takes a screenshot: while the activity is showing, the user took a screenshot the system's way. Android 14 and later only.

## Syntax

```
activity.addEventListener('screenshot', (event) => { })
```

## Event object

A plain [`Event`](../event.md), with no other fields and without the captured image. `target` is the activity. `cancelable` is `false` and `preventDefault()` has no effect: the screenshot has already been taken and can't be stopped.

To keep the activity's content out of screenshots, use [`isSecure`](issecure.md).

## When it is dispatched

- Dispatched after the user takes a screenshot; the callback runs a little after the screenshot was taken.
- Only the system's screenshots count: the user pressing the phone's screenshot buttons, or tapping the screenshot button in the system's interface. Verified on a Pixel 6 (Android 17) with the system's screenshot key. Screenshots taken with debugging commands from a computer don't dispatch it.
- Dispatched only while this activity is showing. A screenshot taken while the app is in the background doesn't dispatch it.
- While there is a `screenshot` listener, every time the user takes a screenshot the system shows a notice telling the user that this app detected the screenshot. So add the listener only on the screens that need to know about screenshots, and remove it when leaving them. After the last listener is removed, the system no longer detects screenshots for this activity; add one again, and the event comes again.
- It is no longer dispatched after the activity is destroyed.

### Android 13 and earlier

Android 13 and earlier don't have this event. Adding a listener doesn't throw and logs no warning, and the event never comes. To know whether it can come, check `Build.VERSION.SDK_INT >= 34` first (see [`Build.VERSION`](../build/version.md)).

### Permission to declare

Declare `android.permission.DETECT_SCREEN_CAPTURE` in `permissions` in `nacre.config.json`. It is granted as soon as the app is installed: no dialog is shown, and there is no need to request it with [`requestPermissions()`](requestpermissions.md).

```json
{
  "permissions": ["android.permission.DETECT_SCREEN_CAPTURE"]
}
```

Without the declaration, on a phone with Android 14 or later, adding the first `screenshot` listener to an activity prints a warning to the console, and the event never comes:

```
[Nacre] screenshot: the App does not declare android.permission.DETECT_SCREEN_CAPTURE (add it to nacre.config.json's permissions); the event will not be sent
```

## Examples

Both snippets need the permission above declared in `nacre.config.json` first.

```js
application.addEventListener('activitycreate', (e) => {
  const activity = e.activity;
  if (Build.VERSION.SDK_INT < 34) return;
  activity.addEventListener('screenshot', () => {
    console.log('The user took a screenshot');
  });
});
```

**Effect**: When the user takes a screenshot while the activity is showing, the console prints `The user took a screenshot`. On Android 13 and earlier, nothing is printed.

Caring about screenshots only while a payment code is shown:

```js
application.addEventListener('activitycreate', (e) => {
  const activity = e.activity;
  const code = new TextView();
  code.text = 'Payment code 1234 5678';
  const warn = () => {
    console.log('The payment code was captured; remind the user not to send it to anyone');
  };

  activity.contentView = code;
  activity.addEventListener('screenshot', warn);
  setTimeout(() => {
    activity.removeEventListener('screenshot', warn);
    activity.contentView = null;
  }, 60000);
});
```

**Effect**: A screenshot taken during the 60 seconds the payment code is shown prints `The payment code was captured; remind the user not to send it to anyone`; after 60 seconds the payment code is removed, and a screenshot prints nothing.

## Corresponding Android API

`Activity.registerScreenCaptureCallback(executor, callback)` and `unregisterScreenCaptureCallback(callback)`; the callback is `Activity.ScreenCaptureCallback.onScreenCaptured()`. In Java you register it in `onStart()` and unregister it in `onStop()` yourself; here adding a listener registers it, and removing the last listener unregisters it.

## See also

- [`isSecure`](issecure.md): keep the activity out of screenshots
- [`Build.VERSION`](../build/version.md): the system's API level
- [Configuring the app](../../guides/project-config.md#declaring-permissions): declaring permissions in `nacre.config.json`
