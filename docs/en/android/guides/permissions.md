# Requesting runtime permissions

This guide shows how to obtain runtime permissions that require user approval: declaring them in configuration, checking before use, requesting them, and handling denials. It uses `checkSelfPermission()` on [`Application`](../api/application.md), plus `requestPermissions()` and `shouldShowRequestPermissionRationale()` on [`Activity`](../api/activity.md).

Android permissions fall into two categories:

- **Normal permissions** (such as `android.permission.INTERNET`): granted at install time once declared in `nacre.config.json`.
- **Runtime permissions** (such as camera, microphone, location, notifications): declared in `nacre.config.json` and requested via a system dialog at runtime.

Always pass full permission names, such as `android.permission.CAMERA`.

## Recommended practices

- **Request at the moment the user needs the feature, not on startup.** Asking when the user taps "Take photo" makes the purpose obvious.
- **Check `checkSelfPermission()` before every sensitive operation.** Users can change permissions in system Settings at any time.
- **Explain first when `shouldShowRequestPermissionRationale()` is `true`.** Show your own UI rationale before prompting again after a denial.
- **Degrade gracefully when denied.** Keep the rest of your app usable with a clear explanation.

## First request

Declare the permission in `nacre.config.json`:

```json
{
  "permissions": ["android.permission.CAMERA"]
}
```

After updating `permissions`, regenerate and reinstall the native project; see [Configuring the app](project-config.md#declaring-permissions).

Then check and request when the user taps a button:

```js
const CAMERA = 'android.permission.CAMERA';

application.addEventListener('activitycreate', (e) => {
  const activity = e.activity;
  const dp = (n) => Math.round(n * activity.density);

  const button = new TextView(activity);
  button.text = 'Take photo';
  button.setTextSize(0, dp(24));
  button.setPadding(dp(24), dp(80), dp(24), 0);
  button.isClickable = true;
  button.addEventListener('click', async () => {
    if (application.checkSelfPermission(CAMERA) === 'granted') {
      console.log('Camera permission already granted');
      return;
    }
    const result = await activity.requestPermissions([CAMERA]);
    console.log('Camera permission:', result[CAMERA]);
  });
  activity.setContentView(button);
});
```

**Effect**

- Tapping "Take photo" opens the system permission dialog.
- Granting logs `Camera permission: granted`; denying logs `Camera permission: denied`.
- Tapping again after granting skips the dialog and logs `Camera permission already granted`.

The snippets below reuse `CAMERA` and `activity`:

```js
const CAMERA = 'android.permission.CAMERA';
const activity = application.activities[0];
if (activity === undefined) throw new Error('No activity yet');
```

## Checking current permission status

```js
const state = application.checkSelfPermission(CAMERA);
console.log(state);
```

**Effect**: Logs `'granted'` if held, or `'denied'` otherwise.

- Permission state belongs to the app, so `checkSelfPermission()` lives on `application` (not `Activity`) and works even when no activity exists.
- Undeclared or unknown permissions return `'denied'`; missing arguments or `''` throw `TypeError`.

## Explaining why before asking again

After one denial, `shouldShowRequestPermissionRationale()` becomes `true` (it is `false` before asking and once granted):

```js
async function askForCamera() {
  if (application.checkSelfPermission(CAMERA) === 'granted') return true;
  if (activity === undefined) return false;
  if (activity.shouldShowRequestPermissionRationale(CAMERA)) {
    // Show your own explanation UI here before continuing
    console.log('Camera access is needed to scan barcodes');
  }
  const result = await activity.requestPermissions([CAMERA]);
  return result[CAMERA] === 'granted';
}

console.log('Can use camera:', await askForCamera());
```

**Effect**: The first call shows the system dialog directly. After a denial, the rationale runs before prompting again, returning `true` or `false`.

You can build the rationale UI as an overlay view; see [Building overlays and menus with views](overlays.md).

## Requesting multiple permissions at once

Pass any `Iterable<string>` (such as an array or `Set`; duplicates are deduplicated). All requested permissions must be declared in `nacre.config.json`:

```js
const MICROPHONE = 'android.permission.RECORD_AUDIO';
const result = await activity.requestPermissions([CAMERA, MICROPHONE]);
for (const [name, state] of Object.entries(result)) {
  console.log(name, state);
}
```

**Effect**: Resolves to an object keyed in request order, for example `android.permission.CAMERA granted` and `android.permission.RECORD_AUDIO denied`.

- Permissions already held are not prompted again and resolve directly as `'granted'`.

## After a denial

Denying resolves the promise with `'denied'` rather than rejecting.

- After one denial, a subsequent request prompts again and `shouldShowRequestPermissionRationale()` is `true`.
- After repeated denials ("Don't ask again"), requests immediately resolve with `'denied'` and `shouldShowRequestPermissionRationale()` returns `false`. Offer a button calling [`application.openSettings()`](../api/application.md#instance-methods) so the user can enable it manually.

## When the user changes permissions in system Settings

Users can grant or revoke permissions at any time in Settings:

- **Granted**: `checkSelfPermission()` returns `'granted'` on the next read.
- **Revoked**: Android typically terminates the app process; returning restarts from `main.js`.

Re-check in `resume` to refresh your UI:

```js
activity.addEventListener('resume', () => {
  const canTakePhoto = application.checkSelfPermission(CAMERA) === 'granted';
  console.log('Can take photo:', canTakePhoto);
});
```

## Errors when requesting

These errors throw synchronously before any dialog appears:

- Missing argument or non-iterable input (such as passing a single string `'android.permission.CAMERA'`): `TypeError`.
- Empty array: `RangeError`.
- Any permission not declared in `nacre.config.json`: `TypeError` whose message identifies the undeclared permission, mentions `"permissions" in nacre.config.json`, and lists declared permissions.
- Another `requestPermissions()` call is already pending on the same activity: `InvalidStateError`.
- The activity is already destroyed: `InvalidStateError` (`shouldShowRequestPermissionRationale()` also throws `InvalidStateError`, while `application.checkSelfPermission()` still works).

If the activity is destroyed while waiting for the user's answer, the pending `Promise` rejects with `DOMException` (`name === 'AbortError'`):

```js
try {
  await activity.requestPermissions([CAMERA]);
} catch (err) {
  if (err instanceof DOMException && err.name === 'AbortError') {
    console.log('Activity closed before permission answered');
  } else {
    throw err;
  }
}
```

## See also

- [`Application`](../api/application.md): `checkSelfPermission()` and `openSettings()`
- [`Activity`](../api/activity.md): `requestPermissions()` and `shouldShowRequestPermissionRationale()`
- [Configuring the app](project-config.md#declaring-permissions): declaring permissions in `nacre.config.json`
- [Handling activities and their lifecycle](activities.md): `resume` and lifecycle events
