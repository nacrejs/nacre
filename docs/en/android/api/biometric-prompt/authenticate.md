---
type: reference
native: "android.hardware.biometrics.BiometricPrompt#authenticate"
---

# `BiometricPrompt`: `authenticate()` method

The **`authenticate()`** method shows the system's authentication dialog over an activity and returns a `Promise`: it fulfills when the user authenticates, and rejects when the user closes the dialog or can't be verified.

## Syntax

```
authenticate(activity)
authenticate(activity, { signal })
```

### Parameters

**`activity`**

The activity the dialog is shown over, an [`Activity`](../activity.md). It must not already be destroyed.

**`options.signal`**

Optional, an [`AbortSignal`](../abort-signal.md). When it is aborted, the dialog closes and the `Promise` is rejected with this `signal`'s [`reason`](../abort-signal/reason.md). When it is already aborted at the time of the call, no dialog is shown and the `Promise` is rejected right away with `signal.reason`.

### Return value

`Promise<object>`. When the user authenticates, it fulfills with a frozen object with a single member:

| Member | Value |
| --- | --- |
| `authenticationType` | How the user authenticated: `'biometric'` (a fingerprint or the face) or `'deviceCredential'` (the screen lock) |

When the user can't be verified, or leaves without authenticating, the `Promise` is rejected with a [`DOMException`](../dom-exception.md):

- `name` depends on the reason; see the table below.
- `message` is `Failed to execute 'authenticate' on 'BiometricPrompt': ` followed by `cause.message`, or by `cause.code` when the system gave no words.
- `cause` is an `Error` whose `name` is `'BiometricPromptError'`, whose `code` is one of the reasons in the table below, and whose `message` is the system's own words, in the phone's language.

| `cause.code` | `name` | When |
| --- | --- | --- |
| `'negativeButton'` | `NotAllowedError` | The user tapped the negative button ([`negativeButtonText`](negativebuttontext.md)). `cause.message` is `The user pressed the negative button` |
| `'userCanceled'` | `NotAllowedError` | The user closed the dialog with the back key |
| `'lockout'` | `NotAllowedError` | Too many failed tries; biometrics are locked for a while and can be used again later |
| `'lockoutPermanent'` | `NotAllowedError` | Locked out too many times; biometrics can't be used until the user unlocks the phone with the screen lock |
| `'canceled'` | `AbortError` | The system canceled the authentication: the app left the foreground, or the activity was destroyed (then `cause.message` is `The activity was destroyed`) |
| `'timeout'` | `TimeoutError` | No result after waiting too long |
| `'noBiometrics'` | `NotSupportedError` | Only biometrics are allowed, and the user hasn't enrolled a fingerprint or face |
| `'noDeviceCredential'` | `NotSupportedError` | The screen lock is allowed, and the user hasn't set one |
| `'hwNotPresent'` | `NotSupportedError` | The phone doesn't have the sensor needed |
| `'hwUnavailable'` | `NotSupportedError` | The sensor can't be used right now |
| `'securityUpdateRequired'` | `NotSupportedError` | A security vulnerability was found in the sensor; it can't be used until a system update |
| `'identityCheckNotActive'` | `NotSupportedError` | Identity Check was asked for and isn't in effect right now. From Android 16 |
| `'notEnabledForApps'` | `NotSupportedError` | The system doesn't allow biometrics to verify the user in apps. From Android 16 |
| `'unableToProcess'` | `UnknownError` | The sensor couldn't process what it read |
| `'noSpace'` | `UnknownError` | The system has no space to complete the operation |
| `'vendor'` | `UnknownError` | An error defined by the phone's maker |
| `'unknown'` | `UnknownError` | An error the runtime doesn't know: from an Android newer than this runtime, or something unexpected while the system showed the dialog |

When the `signal` is aborted, the error is `signal.reason`, not a `DOMException` with a `cause` like those above: when no reason was given, it is a `DOMException` whose `name` is `'AbortError'`, with no `cause`.

### Exceptions

These are thrown on the spot, when it is called, and no dialog is shown.

**`TypeError`**

- No argument: `Failed to execute 'authenticate' on 'BiometricPrompt': 1 argument required, but only 0 present.`
- `activity` is not an `Activity`, for example a plain object: `Failed to execute 'authenticate' on 'BiometricPrompt': expected an Activity, got Object`
- The second argument is not an object: `Failed to execute 'authenticate' on 'BiometricPrompt': options must be an object, got 5`
- `signal` is not an `AbortSignal`: `Failed to execute 'authenticate' on 'BiometricPrompt': options.signal must be an AbortSignal, got Object`
- `android.permission.USE_BIOMETRIC` isn't declared in `nacre.config.json`: `Failed to execute 'authenticate' on 'BiometricPrompt': "android.permission.USE_BIOMETRIC" is not declared in the App's manifest; add it to "permissions" in nacre.config.json`

**`DOMException`**

- The activity is already destroyed, `InvalidStateError`: `Failed to execute 'authenticate' on 'BiometricPrompt': the activity has been destroyed`
- This `BiometricPrompt`'s dialog is still showing, `InvalidStateError`: `Failed to execute 'authenticate' on 'BiometricPrompt': this prompt is already showing its dialog`. Call it again after the previous `Promise` fulfills or rejects.

## Description

- When the user tries once and isn't recognized, the `Promise` doesn't reject: the dialog stays, the user can try again, and [`authenticationfailed`](authenticationfailed-event.md) is dispatched on the `BiometricPrompt`. The hints the system gives while the sensor reads are dispatched as [`authenticationhelp`](authenticationhelp-event.md). Both events arrive before the `Promise` settles.
- After the `Promise` fulfills or rejects, the same `BiometricPrompt` can call `authenticate()` again and show the dialog again.
- Calling [`canAuthenticate()`](../biometric-manager/canauthenticate.md) first isn't required: when the user can't be verified, the `Promise` rejects with `NotSupportedError`.

## Examples

### Continue only after the user authenticates

```js
/** @param {Activity} activity */
async function confirmPayment(activity) {
  const prompt = new BiometricPrompt({
    title: 'Confirm payment',
    allowedAuthenticators: ['biometricStrong', 'deviceCredential'],
  });
  try {
    const { authenticationType } = await prompt.authenticate(activity);
    console.log('Confirmed', authenticationType);
    return true;
  } catch (err) {
    if (!(err instanceof DOMException)) throw err;
    const cause = /** @type {BiometricPromptError | undefined} */ (err.cause);
    console.log('Not confirmed', err.name, cause === undefined ? '' : cause.code);
    return false;
  }
}
```

**Effect**

- Calling `confirmPayment(activity)` shows the authentication dialog.
- When the user passes with strong biometrics, the console prints `Confirmed biometric`; when they pass with the screen lock instead, it prints `Confirmed deviceCredential`.
- When the user presses the back key, it prints `Not confirmed NotAllowedError userCanceled`.

### Close it after 30 seconds without authentication

```js
/** @param {Activity} activity */
async function unlockWithTimeout(activity) {
  const prompt = new BiometricPrompt({ title: 'Unlock', negativeButtonText: 'Cancel' });
  try {
    await prompt.authenticate(activity, { signal: AbortSignal.timeout(30000) });
    console.log('Unlocked');
  } catch (err) {
    if (err instanceof DOMException && err.name === 'TimeoutError' && err.cause === undefined) {
      console.log('No authentication in 30 seconds; closed');
    }
  }
}
```

**Effect**: Calling `unlockWithTimeout(activity)` shows the dialog; when the user does nothing for 30 seconds, the dialog closes and the console prints `No authentication in 30 seconds; closed`.

The `reason` of `AbortSignal.timeout()` is a `DOMException` whose `name` is `'TimeoutError'`. The system's own `'timeout'` after waiting too long is also `TimeoutError`; tell the two apart by whether there is a `cause`.

### Invalid values

```js
/** @param {Activity} activity */
function showTwice(activity) {
  const prompt = new BiometricPrompt({ title: 'Verify your identity', negativeButtonText: 'Cancel' });
  prompt.authenticate(activity).catch(() => {});
  try {
    prompt.authenticate(activity);
  } catch (err) {
    if (err instanceof DOMException) console.log(err.name);
  }
}
```

**Effect**: Calling `showTwice(activity)` shows one dialog, and the console prints `InvalidStateError`: the first dialog is still showing.

## Corresponding Android API

`BiometricPrompt.authenticate(CancellationSignal, Executor, AuthenticationCallback)`. Java splits the result across the callback's methods:

- `onAuthenticationSucceeded(result)`: here the `Promise` fulfills. `AUTHENTICATION_RESULT_TYPE_BIOMETRIC` and `AUTHENTICATION_RESULT_TYPE_DEVICE_CREDENTIAL` from `result.getAuthenticationType()` are `'biometric'` and `'deviceCredential'`.
- `onAuthenticationError(errorCode, errString)`: here the `Promise` is rejected. `cause.code` is the camel-case name of Java's `BIOMETRIC_ERROR_…` constant without the prefix (`BIOMETRIC_ERROR_USER_CANCELED` is `'userCanceled'`), and `cause.message` is `errString`.
- The negative button's listener: here the `Promise` is rejected with `cause.code` `'negativeButton'`.
- `onAuthenticationFailed()` and `onAuthenticationHelp()`: here they are the [`authenticationfailed`](authenticationfailed-event.md) and [`authenticationhelp`](authenticationhelp-event.md) events.

Java cancels with `CancellationSignal.cancel()`; here an `AbortSignal` does it. Java takes a `Context` in `new BiometricPrompt.Builder(context)`; here none is given at creation, and the activity is given when the dialog is shown.

## See also

- [Authenticating the user with a fingerprint, the face or the screen lock](../../guides/biometrics.md)
- [`BiometricManager.canAuthenticate()`](../biometric-manager/canauthenticate.md): check first whether the user can be verified
- [`AbortController`](../abort-controller.md): closing the dialog from code
- [`DOMException`](../dom-exception.md)
