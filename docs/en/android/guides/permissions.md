# Requesting runtime permissions

This guide covers how the App gets the permissions the user has to agree to: declaring them in the configuration, checking whether the App has one when it needs it, asking the user when it does not, and what to do when the user says no. It uses [`Application`](../api/application.md)'s [`checkSelfPermission()`](../api/application/checkselfpermission.md), and [`Activity`](../api/activity.md)'s [`requestPermissions()`](../api/activity/requestpermissions.md) and [`shouldShowRequestPermissionRationale()`](../api/activity/shouldshowrequestpermissionrationale.md).

Android has two kinds of permissions:

- **Normal permissions**, like the network and vibration. Once declared in `nacre.config.json`, the App has them as soon as it is installed.
- **Runtime permissions**, like the camera, the microphone, location and contacts. After declaring them, the App also has to ask the user while it runs: the system shows a dialog, and the App has the permission only if the user agrees.

Permissions always use the full name, like `android.permission.CAMERA`.

## Recommended approach

- **Ask when the user is about to use the feature, not at startup.** If the camera permission is asked when the user taps "Take photo", they know why the App wants it.
- **Read `checkSelfPermission()` every time before using the permission.** The user can change permissions in the system settings at any time, and the App gets no notification.
- **When the user has denied once, explain why first.** When `shouldShowRequestPermissionRationale()` is `true`, explain it in the App's own UI first, and ask after the user has read it.
- **Keep the App usable without the permission.** Show a message for the feature that cannot work; everything else works as usual.

## A first request

First declare the permissions to use in the project's `nacre.config.json`:

```json
{
  "permissions": ["android.permission.CAMERA"]
}
```

After changing `permissions`, generate the project again and install it on the phone again; see [Configuring the app](project-config.md#declaring-permissions).

Then in `main.js`, when the user taps the button, check first and ask if the App does not have it:

```js
const CAMERA = 'android.permission.CAMERA';

application.addEventListener('activitycreate', (e) => {
  const activity = e.activity;
  const button = new TextView();
  button.text = 'Take photo';
  button.textSize = 24;
  button.paddingTop = 80;
  button.paddingStart = 24;
  button.addEventListener('click', async () => {
    if (application.checkSelfPermission(CAMERA) === 'granted') {
      console.log('Already have the camera permission');
      return;
    }
    const result = await activity.requestPermissions([CAMERA]);
    console.log('Camera permission', result[CAMERA]);
  });
  activity.contentView = button;
});
```

**Result**:

- The user taps "Take photo" and the system's dialog asks whether to allow the App to take pictures.
- If the user allows it (the button for allowing while the App is in use), the console prints `Camera permission granted`; if they deny it, it prints `Camera permission denied`.
- After agreeing, tapping "Take photo" again shows no dialog and prints `Already have the camera permission`.

The dialog is the system's, and the text on its buttons follows the phone's language.

The sections below reuse `CAMERA` and `activity` from here. To try one section on its own, write these lines first, then that section's code:

```js
const CAMERA = 'android.permission.CAMERA';
const activity = application.activities[0];
if (activity === undefined) throw new Error('No activity yet');
```

## Checking whether the App has it

```js
const state = application.checkSelfPermission(CAMERA);
console.log(state);
```

**Result**: prints `granted` when the App has the camera permission, `denied` when it does not.

- The answer is the App's, whichever activity asks, so the method is on `application`. It can be called with no activity at all.
- A permission not declared in `nacre.config.json` reads `denied`.

## Explaining why the permission is needed

After the user has denied once, `shouldShowRequestPermissionRationale()` is `true`. Explain in the App's own UI why the permission is needed first, and ask after the user has read it:

```js
async function askForCamera() {
  if (application.checkSelfPermission(CAMERA) === 'granted') return true;
  if (activity === undefined) return false;
  if (activity.shouldShowRequestPermissionRationale(CAMERA)) {
    // Replace this with the App's own explanation, and go on once the user has read it
    console.log('Taking photos uses the camera to scan barcodes on products');
  }
  const result = await activity.requestPermissions([CAMERA]);
  return result[CAMERA] === 'granted';
}

console.log('Can use the camera', await askForCamera());
```

**Result**: the first call shows the dialog right away. After the user has denied once, a call first prints `Taking photos uses the camera to scan barcodes on products`, then shows the dialog. Finally it prints `Can use the camera true` or `Can use the camera false`.

The explanation can be built from views on the top layer of the activity; see [Building dialogs and menus from views](overlays.md).

## Asking for several permissions at once

Recording video takes both the camera and the microphone permission, and they can be asked together. Both must be declared in `nacre.config.json`:

```js
const MICROPHONE = 'android.permission.RECORD_AUDIO';
const result = await activity.requestPermissions([CAMERA, MICROPHONE]);
for (const [name, state] of Object.entries(result)) {
  console.log(name, state);
}
```

**Result**: the system asks about the two permissions one after the other. Once the user has answered both, two lines are printed in the order asked, like `android.permission.CAMERA granted` and `android.permission.RECORD_AUDIO denied`.

- The result has one key per permission asked. The user agreeing to one and denying the other is common, so look at each.
- A permission the App already has is not asked again; it is still in the result, as `granted`. When the App has them all, no dialog shows and the promise fulfills right away.

## After the user says no

When the user denies it, `requestPermissions()` fulfills with `denied`; it is not an error.

- After one denial, asking again still shows the dialog. Before that, `shouldShowRequestPermissionRationale()` is `true`: explain why first.
- After two denials, Android no longer shows the dialog: the request gives `denied` right away, and `shouldShowRequestPermissionRationale()` goes back to `false`. Then the only way is to tell the user to turn it on in the App's permissions in the system settings.

## The user changed a permission in the system settings

The user can grant and revoke the App's permissions in the system settings at any time, and Android sends no notification:

- **Granted**: the App keeps running. Calling `checkSelfPermission()` again reads `granted`.
- **Revoked**: the system ends the App's process. When the user comes back to the App it starts over from `main.js`.

So read it again when the activity comes back to the front, and update the UI from the result:

```js
activity.addEventListener('resume', () => {
  const canTakePhoto = application.checkSelfPermission(CAMERA) === 'granted';
  console.log('Can take photos', canTakePhoto);
});
```

**Result**: when the user turns the camera permission on for the App in the system settings and comes back to the App, it prints `Can take photos true`.

## Errors when asking

In these cases `requestPermissions()` throws on the spot, when it is called, and nothing is asked:

- The permission is not declared in `nacre.config.json`: `TypeError`. The message says which permission and lists all the permissions the App declares. Change the configuration and generate the project again.
- The previous request on the same activity has not been answered yet: `InvalidStateError`. Android allows only one request at a time on an activity; ask again once the previous `Promise` has a result.
- The activity is already destroyed: `InvalidStateError`.

If the activity is destroyed after the request is sent and before the user answers, the `Promise` rejects with `AbortError`.

```js
try {
  await activity.requestPermissions([CAMERA]);
} catch (err) {
  if (err instanceof DOMException && err.name === 'AbortError') {
    console.log('The activity is gone; this request is void');
  } else {
    throw err;
  }
}
```

**Result**: when the activity is closed during the request, it prints `The activity is gone; this request is void`.

## See also

- [`checkSelfPermission()`](../api/application/checkselfpermission.md): whether the App has a permission now
- [`requestPermissions()`](../api/activity/requestpermissions.md): ask the user
- [`shouldShowRequestPermissionRationale()`](../api/activity/shouldshowrequestpermissionrationale.md): whether to explain first
- [Configuring the app](project-config.md#declaring-permissions): declaring permissions in `nacre.config.json`
- [Handling activities and their lifecycle](activities.md): `resume` and the other activity events
