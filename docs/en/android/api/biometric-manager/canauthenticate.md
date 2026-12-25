---
type: reference
native: "android.hardware.biometrics.BiometricManager#canAuthenticate"
---

# `BiometricManager`: `canAuthenticate()` method

The **`canAuthenticate()`** method returns whether the given authenticators can be used now: `'success'` when they can, the reason when they can't. It shows no UI.

## Syntax

```
canAuthenticate(authenticators)
```

### Parameters

**`authenticators`**

An array of authenticators, each one of the names below. Listing several asks whether any one of them can be used. Other iterables (a `Set`, for example) work too; a string doesn't count. A name listed twice counts once.

| Name | Meaning |
| --- | --- |
| `'biometricStrong'` | Strong biometrics: a fingerprint or face the system rates as "strong" |
| `'biometricWeak'` | Any biometrics: "strong" and "weak" both count |
| `'deviceCredential'` | The screen lock: a PIN, pattern or password |
| `'identityCheck'` | Identity Check. From Android 16 |

For what each name means in detail, see [`BiometricManager`](../biometric-manager.md#authenticators).

### Return value

A string. Every call asks the system, and the result is for the moment of the call.

| Value | Meaning |
| --- | --- |
| `'success'` | Usable: the user can authenticate with one of these authenticators |
| `'errorNoHardware'` | The phone doesn't have the hardware these authenticators need, for example no fingerprint sensor |
| `'errorHwUnavailable'` | The hardware is there but can't be used right now; try again later |
| `'errorNoneEnrolled'` | The user hasn't enrolled a fingerprint or face, or hasn't set a screen lock |
| `'errorSecurityUpdateRequired'` | A security vulnerability was found in the sensor; it can't be used until a system update fixes it |
| `'errorIdentityCheckNotActive'` | `'identityCheck'` was asked for and Identity Check isn't in effect right now. From Android 16 |
| `'errorNotEnabledForApps'` | The system doesn't allow biometrics to verify the user in apps. From Android 16 |
| `'errorUnknown'` | An Android newer than this runtime gave a reason the runtime doesn't know |

The system doesn't tell the app when the user enrolls or removes a fingerprint, or sets or removes the screen lock, so there is no change event. Call it again when you need the answer, for example in the activity's [`resume`](../activity/resume-event.md) event.

### Exceptions

These are thrown on the spot, when it is called.

**`TypeError`**

- No argument: `Failed to execute 'canAuthenticate' on 'BiometricManager': 1 argument required, but only 0 present.`
- `authenticators` is not an array or another iterable, for example a string: `Failed to execute 'canAuthenticate' on 'BiometricManager': authenticators: expected an array of authenticator names, got "biometricWeak"` (what follows `got` is the value passed in).
- A name isn't recognized: `Failed to execute 'canAuthenticate' on 'BiometricManager': authenticators has no value "face"; expected one of: biometricStrong / biometricWeak / deviceCredential / identityCheck`. Android 15 and earlier have no `'identityCheck'`: passing it throws this error too, and it is not among the names listed.
- `android.permission.USE_BIOMETRIC` isn't declared in `nacre.config.json`: `Failed to execute 'canAuthenticate' on 'BiometricManager': "android.permission.USE_BIOMETRIC" is not declared in the App's manifest; add it to "permissions" in nacre.config.json`

**`RangeError`**

- `authenticators` is empty: `Failed to execute 'canAuthenticate' on 'BiometricManager': authenticators: at least one authenticator name is required`

## Description

- `'success'` means the authentication dialog can be shown now, not that the user will pass.
- Calling [`authenticate()`](../biometric-prompt/authenticate.md) directly without this method works too: when the user can't be verified, the `Promise` from `authenticate()` is rejected. Calling this first lets the app decide in advance whether to show an entry such as "Sign in with fingerprint".

## Examples

### Can a fingerprint or face be used

```js
const status = application.biometricManager.canAuthenticate(['biometricWeak']);
console.log(status);
```

**Result**: When the phone has a fingerprint enrolled, the console prints `success`; when it has no fingerprint or face enrolled, it prints `errorNoneEnrolled`.

### Either biometrics or the screen lock

```js
const status = application.biometricManager.canAuthenticate(['biometricStrong', 'deviceCredential']);
console.log(status === 'success' ? 'Can verify' : 'Cannot verify: ' + status);
```

**Result**: When the phone has a screen lock, the console prints `Can verify`, whether or not a fingerprint is enrolled.

### Invalid values

```js
try {
  // @ts-expect-error 'face' is not an authenticator name
  application.biometricManager.canAuthenticate(['face']);
} catch (err) {
  console.log(err instanceof TypeError);
}
```

**Result**: The console prints `true`.

## Corresponding Android API

`BiometricManager.canAuthenticate(int authenticators)`. In Java `authenticators` is an integer combining `Authenticators.BIOMETRIC_STRONG`, `BIOMETRIC_WEAK`, `DEVICE_CREDENTIAL` and `IDENTITY_CHECK` with bitwise OR; here it is an array of names: `BIOMETRIC_STRONG | DEVICE_CREDENTIAL` is written `['biometricStrong', 'deviceCredential']`. Java returns integer constants such as `BIOMETRIC_SUCCESS` and `BIOMETRIC_ERROR_NO_HARDWARE`; here they are camel-case names without the `BIOMETRIC_` prefix: `BIOMETRIC_ERROR_NO_HARDWARE` is `'errorNoHardware'`. The no-argument `canAuthenticate()` is deprecated in Java; here `authenticators` must be given.

## See also

- [`BiometricManager`](../biometric-manager.md)
- [`BiometricPrompt`](../biometric-prompt.md): when it can be used, ask the user to authenticate with it
- [Authenticating the user with a fingerprint, the face or the screen lock](../../guides/biometrics.md#checking-whether-it-can-be-used)
