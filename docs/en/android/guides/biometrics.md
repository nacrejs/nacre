# Authenticating the user with a fingerprint, the face or the screen lock

This guide covers how to confirm, before a sensitive operation such as viewing a balance or paying, that the person holding the phone is its owner: declaring the permission in the configuration, checking whether the user can be verified, showing the system's authentication dialog, and what to do when the user cancels or can't be verified. It uses [`BiometricManager`](../api/biometric-manager.md), [`BiometricPrompt`](../api/biometric-prompt.md) and [`BiometricHelpEvent`](../api/biometric-help-event.md).

A few terms:

- **Biometrics**: confirming who the user is from a physical trait; on Android that is the fingerprint and the face. Android sorts them into two classes, "strong" and "weak", by how well they resist spoofing; the phone decides which class each one is in.
- **Screen lock**: the PIN, pattern or password the user unlocks the phone with.
- **Authentication dialog**: a dialog the system draws over the activity to ask the user to authenticate. It looks the same whichever app shows it; the app only decides the text on it and which authenticators are allowed.

The app never gets the fingerprint or face itself; it only learns whether the user passed.

## Recommended approach

- **Check with `canAuthenticate()` first, then decide whether to show the entry.** When the phone has no fingerprint enrolled, don't show "Sign in with fingerprint"; go straight to the app's own password sign-in.
- **Check every time before using it.** The user can enroll or remove a fingerprint at any time, and the system doesn't tell the app.
- **Write the negative button as what the user can do next.** For example "Use password": when the user taps it, the app switches to its own password sign-in.
- **Use `'biometricStrong'` for sensitive operations such as payments, optionally with `'deviceCredential'`.** With the screen lock allowed, users without an enrolled fingerprint can authenticate too.
- **Handle rejections by `cause.code`, not by `message`.** `message` is the system's own words and changes with the phone's language.

## A first example

First declare `android.permission.USE_BIOMETRIC` in the project's `nacre.config.json`:

```json
{
  "permissions": ["android.permission.USE_BIOMETRIC"]
}
```

It is a normal permission: once declared, the app has it as soon as it is installed, and no dialog asks the user. After changing `permissions`, generate the project again and install it on the phone again; see [Configuring the app](project-config.md#declaring-permissions). Without it, methods such as `canAuthenticate()` and `authenticate()` throw `TypeError`, and the message says to add it to `permissions`.

Then in `main.js`, when the user taps "View balance", check whether biometrics can be used, and if so show the authentication dialog:

```js
application.addEventListener('activitycreate', (e) => {
  const activity = e.activity;
  const button = new TextView();
  button.text = 'View balance';
  button.textSize = 24;
  button.paddingTop = 80;
  button.paddingStart = 24;
  button.addEventListener('click', async () => {
    const status = application.biometricManager.canAuthenticate(['biometricWeak']);
    if (status !== 'success') {
      console.log('Biometrics unavailable', status);
      return;
    }
    const prompt = new BiometricPrompt({
      title: 'Verify your identity',
      subtitle: 'Confirm it is you before viewing the balance',
      negativeButtonText: 'Use password',
    });
    try {
      const result = await prompt.authenticate(activity);
      console.log('Verified', result.authenticationType);
    } catch (err) {
      if (err instanceof DOMException) console.log('Not verified', err.name);
    }
  });
  activity.contentView = button;
});
```

**Effect**

- When the phone has no fingerprint or face enrolled, tapping "View balance" prints `Biometrics unavailable errorNoneEnrolled` and shows no dialog.
- When one is enrolled, tapping "View balance" shows the system's authentication dialog, with a "Use password" button on it.
- When the user authenticates with an enrolled fingerprint, the dialog closes and the console prints `Verified biometric`.
- When the user taps "Use password" or presses the back key, the dialog closes and the console prints `Not verified NotAllowedError`.

The sections below reuse `activity` from here. To try a section on its own, write these lines first, then the code of that section:

```js
const activity = application.activities[0];
if (activity === undefined) throw new Error('No activity yet');
const manager = application.biometricManager;
```

## Checking whether it can be used

`canAuthenticate()` takes an array of authenticators and returns `'success'` or the reason they can't be used:

```js
function biometricEntry() {
  const status = manager.canAuthenticate(['biometricWeak']);
  switch (status) {
    case 'success':
      return 'Sign in with fingerprint or face';
    case 'errorNoneEnrolled':
      return 'Enroll a fingerprint in the system settings to sign in with it';
    default:
      return null;
  }
}

console.log(biometricEntry());
```

**Effect**: When the phone has a fingerprint enrolled, it prints `Sign in with fingerprint or face`; when it has none, it prints `Enroll a fingerprint in the system settings to sign in with it`; for other reasons such as no sensor, it prints `null`, and the app doesn't show this entry.

- The result is only for the moment of the call; every call asks the system.
- The user may leave the app to enroll a fingerprint in the system settings; check again when they come back:

```js
activity.addEventListener('resume', () => {
  console.log('Biometrics usable now', manager.canAuthenticate(['biometricWeak']) === 'success');
});
```

**Effect**: When the user enrolls a fingerprint in the system settings and comes back to the app, it prints `Biometrics usable now true`.

## Allowing the screen lock instead

With `'deviceCredential'` in `allowedAuthenticators`, the user can also authenticate by entering the screen lock. Then `negativeButtonText` can't be given: the dialog has no negative button, and has an entry for switching to the screen lock.

```js
async function confirmPayment() {
  const methods = /** @type {const} */ (['biometricStrong', 'deviceCredential']);
  if (manager.canAuthenticate(methods) !== 'success') return false;
  const prompt = new BiometricPrompt({
    title: 'Confirm payment',
    description: 'Pay $128.00 to example.com',
    allowedAuthenticators: methods,
  });
  try {
    const { authenticationType } = await prompt.authenticate(activity);
    console.log('Confirmed', authenticationType);
    return true;
  } catch (err) {
    if (err instanceof DOMException) return false;
    throw err;
  }
}

confirmPayment().then((ok) => console.log('Payment', ok ? 'continues' : 'canceled'));
```

**Effect**

- The dialog has an entry for switching to the screen lock.
- When the user passes with strong biometrics, it prints `Confirmed biometric`; when they enter the right screen lock, it prints `Confirmed deviceCredential`. Then it prints `Payment continues`.
- When the user presses the back key, it prints `Payment canceled`.

As long as the phone has a screen lock, `canAuthenticate(['biometricStrong', 'deviceCredential'])` is `'success'`, and users without an enrolled fingerprint can authenticate too.

## When the user cancels or can't be verified

When the `Promise` from `authenticate()` is rejected, the error is a `DOMException`. `name` gives the broad category, and `cause.code` the specific reason:

```js
/**
 * Shows the dialog and returns the outcome: 'ok', 'password', 'cancel', 'locked' or 'unavailable'
 * @param {BiometricPrompt} prompt
 */
async function verify(prompt) {
  try {
    await prompt.authenticate(activity);
    return 'ok';
  } catch (err) {
    if (!(err instanceof DOMException)) throw err;
    const cause = /** @type {BiometricPromptError | undefined} */ (err.cause);
    if (cause === undefined) return 'cancel';
    switch (cause.code) {
      case 'negativeButton':
        return 'password';
      case 'lockout':
      case 'lockoutPermanent':
        return 'locked';
      default:
        return err.name === 'NotSupportedError' ? 'unavailable' : 'cancel';
    }
  }
}

verify(new BiometricPrompt({ title: 'Sign in', negativeButtonText: 'Use password' })).then((result) => {
  console.log(result);
});
```

**Effect**: When the user taps "Use password", it prints `password`; when they press the back key, it prints `cancel`.

How to handle each reason:

| `name` | `cause.code` | What to do |
| --- | --- | --- |
| `NotAllowedError` | `'negativeButton'` | The user tapped the negative button: switch to the app's own password sign-in |
| `NotAllowedError` | `'userCanceled'` | The user closed it with the back key: stay on the current screen and do nothing |
| `NotAllowedError` | `'lockout'`, `'lockoutPermanent'` | Too many failures, and biometrics are locked: switch to the app's own password sign-in |
| `AbortError` | `'canceled'` | The system canceled it, for example because the app left the foreground: the user just taps again after coming back |
| `NotSupportedError` | `'noBiometrics'` and others | The user can't be verified now: switch to the app's own password sign-in |
| `TimeoutError`, `UnknownError` | `'timeout'` and others | Let the user try again |

For all the reasons, see [`authenticate()`](../api/biometric-prompt/authenticate.md#return-value).

## Closing the dialog from code

Give `authenticate()` a `signal`; aborting it closes the dialog, and the `Promise` rejects with `signal.reason`:

```js
const controller = new AbortController();
const prompt = new BiometricPrompt({ title: 'Unlock', negativeButtonText: 'Cancel' });
prompt.authenticate(activity, { signal: controller.signal }).catch((err) => {
  console.log(err === controller.signal.reason);
});
setTimeout(() => controller.abort(), 10000);
```

**Effect**: The dialog closes 10 seconds after it appears, and the console prints `true`.

- The error from the `signal` has no `cause`, so it can be told apart from the user or the system closing the dialog.
- When the app leaves the foreground, the system cancels by itself, so there is no need to write code for that: the `Promise` rejects with `AbortError` and `cause.code` `'canceled'`.

## Telling the user how to press

While the dialog is showing, two events are dispatched on the `BiometricPrompt`: `authenticationfailed` when the user tried once and wasn't recognized, and `authenticationhelp`, whose event object is a `BiometricHelpEvent`, when the system gives a hint while the sensor reads.

```js
const prompt = new BiometricPrompt({ title: 'Unlock', negativeButtonText: 'Cancel' });
let failures = 0;
prompt.addEventListener('authenticationfailed', () => {
  failures += 1;
  if (failures === 3) console.log('If it is not recognized, tap "Cancel" to use your password');
});
prompt.addEventListener('authenticationhelp', (e) => {
  console.log(e.helpCode, e.helpString);
});
prompt.authenticate(activity).catch(() => {});
```

**Effect**: After the user presses a finger that isn't enrolled three times in a row, it prints `If it is not recognized, tap "Cancel" to use your password`; when the finger only touches a corner of the sensor, it prints `acquiredPartial` and the line the system gave.

- Neither event rejects the `Promise`: the dialog stays and the user can try again.
- The events are dispatched a little later, all before the `Promise` settles; once there is a result, they are no longer dispatched.

## Not asking again right after a verification

From Android 15, `getLastAuthenticationTime()` gives when the user last authenticated successfully with strong biometrics or the screen lock, on the same clock as `performance.now()`. When the user has just authenticated, the app can skip the dialog:

```js
/** @param {number} ms how many milliseconds still count as just authenticated */
function verifiedWithin(ms) {
  if (manager.getLastAuthenticationTime === undefined) return false;
  const last = manager.getLastAuthenticationTime(['biometricStrong', 'deviceCredential']);
  return last !== null && performance.now() - last < ms;
}

console.log(verifiedWithin(30000) ? 'Authenticated within 30 seconds' : 'Needs authentication');
```

**Effect**: When the user has authenticated with strong biometrics or the screen lock within the last 30 seconds, it prints `Authenticated within 30 seconds`, otherwise `Needs authentication`. On Android 14 and earlier it always prints `Needs authentication`. The record is the system's: unlocking the phone counts too.

## Using the system's wording on a button

From Android 12, `getStrings()` gives what the system calls these authenticators; using it on the app's own button keeps the wording the same as the system's, in the phone's language:

```js
const login = new TextView();
login.text = 'Verify your identity';
if (manager.getStrings !== undefined) {
  const label = manager.getStrings(['biometricWeak']).buttonLabel;
  if (label !== null) login.text = label;
}
```

**Effect**: From Android 12, `login` shows the button text the system gave; on Android 11, or when the system can't give one, it shows `Verify your identity`.

## See also

- [`BiometricManager`](../api/biometric-manager.md): whether the user can be verified
- [`BiometricPrompt`](../api/biometric-prompt.md): the authentication dialog
- [`authenticate()`](../api/biometric-prompt/authenticate.md): all the reasons for a rejection
- [`BiometricHelpEvent`](../api/biometric-help-event.md): the hints the system gives while the sensor reads
- [Configuring the app](project-config.md#declaring-permissions): declaring permissions in `nacre.config.json`
- [Handling activities and their lifecycle](activities.md): `resume` and the other activity events
