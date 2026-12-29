# Authenticating with fingerprint, face, or screen lock

This guide covers verifying that the person holding the phone is the owner before sensitive actions such as viewing balances or confirming payments: declaring the permission, checking availability, showing the system biometric dialog, and handling cancellation or errors. It uses [`BiometricManager`](../api/biometric-manager.md) (`application.biometricManager`) and [`BiometricAuthHelpEvent`](../api/biometric-auth-help-event.md).

A few terms:

- **Biometrics**: confirming identity with physical traits—fingerprint and face on Android. Android divides them into strong and weak tiers based on anti-spoofing strength; which tier a sensor belongs to is decided by the device.
- **Device credential**: the user's screen lock PIN, pattern, or password.
- **Authentication prompt**: a system-drawn dialog overlaid on the activity. Its appearance is consistent across apps; the app configures its text and allowed authenticators.

The app never receives fingerprint or face data itself, only whether authentication succeeded.

## Recommended practices

- **Check `canAuthenticate()` before showing a biometric entry point.** If no fingerprint or face is enrolled, fall back to the app's own password flow.
- **Check again before each use.** Users can enroll or remove biometrics at any time without notifying the app.
- **Label the negative button with the next action.** For example, `'Use password'`, so tapping it transitions to your password sign-in.
- **Use `'biometricStrong'` for sensitive flows, optionally with `'deviceCredential'`.** Allowing device credentials lets users without enrolled biometrics authenticate with their screen lock.
- **Branch rejections on `err.name` and `err.code`, not `err.message`.** `message` varies with system locale.

## First example

First declare `android.permission.USE_BIOMETRIC` in `nacre.config.json`:

```json
{
  "permissions": ["android.permission.USE_BIOMETRIC"]
}
```

It is a normal permission: granted at install time without prompting the user. After editing `permissions`, regenerate and reinstall the app (see [Configuring the app](project-config.md#declaring-permissions)).

Then in `main.js`, check availability when the user taps the button and call `application.biometricManager.authenticate()`:

```js
application.addEventListener('activitycreate', (e) => {
  const activity = e.activity;
  const button = new TextView(activity);
  button.text = 'View balance';
  button.setTextSize(0, 48);
  button.setPadding(32, 80, 32, 32);

  button.addEventListener('click', async () => {
    const bm = application.biometricManager;
    const status = bm.canAuthenticate(['biometricWeak']);
    if (status !== 'success') {
      console.log('Biometrics unavailable', status);
      return;
    }
    try {
      const result = await bm.authenticate({
        title: 'Verify identity',
        subtitle: 'Confirm before viewing balance',
        negativeButtonText: 'Use password',
        activity,
      });
      console.log('Authenticated', result.authenticationType);
    } catch (err) {
      if (err instanceof DOMException) console.log('Failed', err.name, err.code);
    }
  });

  activity.setContentView(button);
});
```

**Result**

- When no fingerprint or face is enrolled, tapping "View balance" logs `Biometrics unavailable errorNoneEnrolled` without showing a dialog.
- When enrolled, tapping "View balance" opens the system dialog with a "Use password" button.
- Authenticating with an enrolled fingerprint closes the dialog and logs `Authenticated biometric`.
- Tapping "Use password" or pressing Back closes the dialog and logs `Failed AbortError userCanceled`.

The following sections reuse `activity` and `manager`:

```js
const activity = application.activities[0];
if (activity === undefined) throw new Error('No activity yet');
const manager = application.biometricManager;
```

## Checking availability first

`canAuthenticate()` takes an array of authenticator types and returns `'success'` or a reason string:

```js
function biometricEntry() {
  const status = manager.canAuthenticate(['biometricWeak']);
  switch (status) {
    case 'success':
      return 'Sign in with fingerprint or face';
    case 'errorNoneEnrolled':
      return 'Enroll a fingerprint in Settings to enable biometric sign-in';
    default:
      return null;
  }
}

console.log(biometricEntry());
```

**Result**: logs `Sign in with fingerprint or face` when enrolled, `Enroll a fingerprint in Settings to enable biometric sign-in` when none is enrolled, or `null` when hardware is missing.

- The result reflects the state at the moment of the call.
- If the user leaves to enroll biometrics in Settings, check again on the activity's `resume` event:

```js
activity.addEventListener('resume', () => {
  console.log('Biometrics usable now', manager.canAuthenticate(['biometricWeak']) === 'success');
});
```

**Result**: after enrolling a fingerprint in Settings and returning to the app, logs `Biometrics usable now true`.

## Allowing device credentials as a fallback

Include `'deviceCredential'` in `allowedAuthenticators` to let the user authenticate with their screen lock PIN, pattern, or password. When `'deviceCredential'` is included, `negativeButtonText` must not be provided:

```js
async function confirmPayment() {
  /** @type {BiometricAuthenticator[]} */
  const methods = ['biometricStrong', 'deviceCredential'];
  if (manager.canAuthenticate(methods) !== 'success') return false;
  try {
    const { authenticationType } = await manager.authenticate({
      title: 'Confirm payment',
      description: 'Pay $128.00 to example.com',
      allowedAuthenticators: methods,
      activity,
    });
    console.log('Confirmed', authenticationType);
    return true;
  } catch (err) {
    if (err instanceof DOMException) return false;
    throw err;
  }
}

confirmPayment().then((ok) => console.log('Payment', ok ? 'proceed' : 'canceled'));
```

**Result**

- The dialog includes an option to use the screen lock.
- Strong biometrics logs `Confirmed biometric`; screen lock logs `Confirmed deviceCredential`, followed by `Payment proceed`.
- Pressing Back logs `Payment canceled`.

As long as a screen lock is set, `canAuthenticate(['biometricStrong', 'deviceCredential'])` returns `'success'` even when no fingerprint is enrolled.

## Handling cancellation and errors

When `authenticate()` rejects, it rejects with a [`DOMException`](../api/dom-exception.md) carrying `.name` and `.code`:

```js
/**
 * Shows the dialog and returns 'ok', 'cancel', 'locked', or 'unavailable'.
 */
async function verify() {
  try {
    await manager.authenticate({
      title: 'Sign in',
      negativeButtonText: 'Use password',
      activity,
    });
    return 'ok';
  } catch (err) {
    if (!(err instanceof DOMException)) throw err;
    const code = /** @type {string | undefined} */ (/** @type {any} */ (err).code);
    if (code === 'lockout' || code === 'lockoutPermanent') return 'locked';
    if (err.name === 'NotAllowedError' || err.name === 'NotSupportedError') return 'unavailable';
    return 'cancel';
  }
}

verify().then((result) => {
  console.log(result);
});
```

**Result**: tapping "Use password" or pressing Back logs `cancel`; missing enrollment or hardware logs `unavailable`.

How to handle each error:

| `err.name` | `err.code` | Action |
| --- | --- | --- |
| `'AbortError'` | `'userCanceled'` | User pressed Back or tapped the negative button: stay or switch to password sign-in |
| `'AbortError'` | `'canceled'` | Canceled via `AbortSignal` or by the system (e.g. app backgrounded): let the user retry on return |
| `'SecurityError'` | `'lockout'`, `'lockoutPermanent'` | Too many failed attempts: fall back to app password |
| `'NotAllowedError'` | `'noBiometrics'`, `'noDeviceCredential'`, `'notEnabledForApps'` | Not enrolled or disabled by policy: fall back to app password |
| `'NotSupportedError'` | `'hwNotPresent'` | No biometric hardware: fall back to app password |
| `'TimeoutError'` | `'timeout'` | Timed out: let the user try again |

See [`BiometricManager`](../api/biometric-manager.md#authenticate) for the full list.

## Closing the prompt programmatically

Pass an [`AbortSignal`](../api/abort-signal.md) as the second argument (or `options.signal`) to dismiss the dialog and reject with `AbortError`:

```js
const controller = new AbortController();
manager.authenticate({
  title: 'Unlock',
  negativeButtonText: 'Cancel',
  activity,
}, controller.signal).catch((err) => {
  if (err instanceof DOMException) console.log(err.name, err.code);
});
setTimeout(() => controller.abort(), 10000);
```

**Result**: after 10 seconds, the dialog dismisses and logs `AbortError canceled`.

## Receiving sensor guidance

While the sensor is reading, recoverable guidance (such as moving a finger too fast or a dirty sensor) is dispatched as an `authhelp` event carrying [`BiometricAuthHelpEvent`](../api/biometric-auth-help-event.md):

```js
/** @param {BiometricAuthHelpEvent} e */
const onHelp = (e) => {
  console.log(e.helpCode, e.helpString);
};
manager.addEventListener('authhelp', onHelp);
manager.authenticate({ title: 'Unlock', negativeButtonText: 'Cancel', activity })
  .catch(() => {})
  .finally(() => manager.removeEventListener('authhelp', onHelp));
```

**Result**: touching only the edge of the sensor logs `acquiredPartial` and the localized system message. The prompt remains open so the user can try again.

## Skipping the prompt right after a recent unlock

Starting on Android 15, `getLastAuthenticationTime()` returns the Unix timestamp in milliseconds (matching `Date.now()`) of the last authentication via strong biometrics or device credentials:

```js
/** @param {number} ms */
function verifiedWithin(ms) {
  const last = manager.getLastAuthenticationTime(['biometricStrong', 'deviceCredential']);
  return last !== null && Date.now() - last < ms;
}

console.log(verifiedWithin(30000) ? 'Recently verified' : 'Verify required');
```

**Result**: logs `Recently verified` if authenticated within the last 30 seconds, or `Verify required` otherwise (including on Android 14 and earlier, where `getLastAuthenticationTime()` returns `null`). System-wide unlocks are included.

## Using localized system button labels

Starting on Android 12, `getStrings()` returns system-localized labels for authenticators (and `null` fields below Android 12):

```js
const login = new TextView(activity);
login.text = 'Verify identity';
const label = manager.getStrings(['biometricWeak']).buttonLabel;
if (label !== null) login.text = label;
```

**Result**: on Android 12+, `login.text` uses the system-provided button label in the device locale; on Android 11 or if unavailable, it stays `'Verify identity'`.

## See also

- [`BiometricManager`](../api/biometric-manager.md): checking capability, authenticating, and reading localized labels
- [`BiometricAuthHelpEvent`](../api/biometric-auth-help-event.md): recoverable sensor guidance event
- [Configuring the app](project-config.md#declaring-permissions): declaring permissions in `nacre.config.json`
- [Handling activities and their lifecycle](activities.md): `resume` and other activity events
