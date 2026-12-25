---
type: reference
native: "android.hardware.biometrics.BiometricManager#getLastAuthenticationTime"
---

# `BiometricManager`: `getLastAuthenticationTime()` method

The **`getLastAuthenticationTime()`** method returns when the user last authenticated successfully with the given authenticators. The app uses it to tell whether the user has just authenticated, and if so not show the dialog again.

> **Note**: This method only exists from Android 15. On Android 14 and earlier it is missing; check `manager.getLastAuthenticationTime !== undefined` before using it.

## Syntax

```
getLastAuthenticationTime(authenticators)
```

### Parameters

**`authenticators`**

An array of authenticators. Only the two names below are accepted; listing both gives the most recent of the two:

| Name | Meaning |
| --- | --- |
| `'biometricStrong'` | Strong biometrics: a fingerprint or face the system rates as "strong" |
| `'deviceCredential'` | The screen lock: a PIN, pattern or password |

Other iterables (a `Set`, for example) work too; a string doesn't count.

### Return value

A number, or `null`:

- A number: when the last successful authentication happened, in milliseconds, on the same clock as [`performance.now()`](../performance/now.md). `performance.now() - result` is how many milliseconds ago it was.
- Negative when the authentication happened before this app started.
- `null` when there is no record of a successful authentication.

The number is never greater than `performance.now()` at the time of the call. It is the system's record, not only authentications inside this app: unlocking the phone with a fingerprint or the screen lock counts too.

### Exceptions

**`TypeError`**

- No argument: `Failed to execute 'getLastAuthenticationTime' on 'BiometricManager': 1 argument required, but only 0 present.`
- `authenticators` is not an array or another iterable: `Failed to execute 'getLastAuthenticationTime' on 'BiometricManager': authenticators: expected an array of authenticator names, got "biometricStrong"`
- A name is not an authenticator: `Failed to execute 'getLastAuthenticationTime' on 'BiometricManager': authenticators has no value "face"; expected one of: biometricStrong / biometricWeak / deviceCredential / identityCheck`. On Android 15, `identityCheck` is not among the names listed.
- A name is an authenticator, but not `'biometricStrong'` or `'deviceCredential'`: `Failed to execute 'getLastAuthenticationTime' on 'BiometricManager': only 'biometricStrong' and 'deviceCredential' are accepted, got "biometricWeak"`
- `android.permission.USE_BIOMETRIC` isn't declared in `nacre.config.json`: `Failed to execute 'getLastAuthenticationTime' on 'BiometricManager': "android.permission.USE_BIOMETRIC" is not declared in the App's manifest; add it to "permissions" in nacre.config.json`

**`RangeError`**

- `authenticators` is empty: `Failed to execute 'getLastAuthenticationTime' on 'BiometricManager': authenticators: at least one authenticator name is required`

## Examples

### Don't ask again within 30 seconds

```js
const manager = application.biometricManager;

function verifiedRecently() {
  if (manager.getLastAuthenticationTime === undefined) return false;
  const last = manager.getLastAuthenticationTime(['biometricStrong', 'deviceCredential']);
  return last !== null && performance.now() - last < 30000;
}

console.log(verifiedRecently());
```

**Effect**: From Android 15, when the user has authenticated with strong biometrics or the screen lock within the last 30 seconds, the console prints `true`, otherwise `false`. On Android 14 and earlier it is always `false`.

### Invalid values

```js
const manager = application.biometricManager;
try {
  if (manager.getLastAuthenticationTime !== undefined) {
    // @ts-expect-error only 'biometricStrong' and 'deviceCredential' are accepted
    manager.getLastAuthenticationTime(['biometricWeak']);
  }
} catch (err) {
  console.log(err instanceof TypeError);
}
```

**Result**: From Android 15, the console prints `true`.

## Corresponding Android API

`BiometricManager.getLastAuthenticationTime(int authenticators)`. Java returns a time on `SystemClock.elapsedRealtime()`, or `BIOMETRIC_NO_AUTHENTICATION` when there is no record; here it is converted to the `performance.now()` clock, and is `null` when there is no record. Java throws `IllegalArgumentException` for authenticators other than `BIOMETRIC_STRONG` and `DEVICE_CREDENTIAL`; here `TypeError` is thrown on the spot.

## See also

- [`BiometricManager`](../biometric-manager.md)
- [`performance.now()`](../performance/now.md): the same clock
- [Authenticating the user with a fingerprint, the face or the screen lock](../../guides/biometrics.md#not-asking-again-right-after-a-verification)
