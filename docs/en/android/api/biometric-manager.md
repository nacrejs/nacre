---
type: reference
native: android.hardware.biometrics.BiometricManager
status: partial
---

# `BiometricManager`

**`BiometricManager`** exposes Android biometric and device-credential authentication: checking whether fingerprint, face, or screen lock authentication is available, reading localized system strings and the last authentication timestamp, and presenting the system biometric prompt to authenticate the user. An app has one instance, available on [`application.biometricManager`](application.md).

Before calling its methods, declare `android.permission.USE_BIOMETRIC` in `permissions` inside `nacre.config.json`.

**Inheritance**: [`EventTarget`](event-target.md) → `BiometricManager`

See [Authenticating with fingerprint, face, or screen lock](../guides/biometrics.md) for checking availability, prompting the user, and handling cancellation or errors.

## Constructor

Cannot be constructed with `new`. `new BiometricManager()` throws a `TypeError`. Use [`application.biometricManager`](application.md); each read returns the same object.

## Instance methods

Also inherits [`addEventListener()`](event-target/addeventlistener.md), [`removeEventListener()`](event-target/removeeventlistener.md), and [`dispatchEvent()`](event-target/dispatchevent.md) from [`EventTarget`](event-target.md).

| Method | Description |
| --- | --- |
| `canAuthenticate(authenticators)` | Checks whether the given authenticator combination is currently usable |
| `getStrings(authenticators)` | Returns localized system strings (`buttonLabel`, `promptMessage`, `settingName`) for the authenticators; fields are `null` below Android 12 |
| `getLastAuthenticationTime(authenticators)` | Returns the Unix timestamp in milliseconds (`Date.now()` clock) of the last successful authentication, or `null` if none or below Android 15 |
| `authenticate(options, signal?)` | Displays the system biometric prompt and returns `Promise<BiometricAuthResult>` |
| `cancelAuthentication(token)` | Cancels an active authentication session by internal token; prefer `AbortSignal` for cancellation |

### `canAuthenticate(authenticators)`

Checks whether any authenticator in `authenticators` is usable without showing UI.

- `authenticators`: `BiometricAuthenticator[]`, supporting `'biometricStrong'`, `'biometricWeak'`, `'deviceCredential'`, and `'identityCheck'`. Unknown values throw a `TypeError`.
- **Returns**: one of the following status strings:

| Status | Meaning |
| --- | --- |
| `'success'` | At least one specified authenticator can be used |
| `'errorHwUnavailable'` | Hardware is temporarily unavailable |
| `'errorNoneEnrolled'` | No biometric or device credential is enrolled |
| `'errorNoHardware'` | The device lacks the required hardware |
| `'errorSecurityUpdateRequired'` | A security update is required before use |
| `'errorIdentityCheckNotActive'` | Identity Check is not active (Android 16+) |
| `'errorNotEnabledForApps'` | Biometrics are not enabled for apps by policy (Android 16+) |
| `'errorUnknown'` | Another unrecognized status |

### `getStrings(authenticators)`

Returns a frozen object `{ buttonLabel, promptMessage, settingName }` where each field is `string | null`. Below Android 12 (API 31) or when the system cannot provide a label, fields are `null`.

### `getLastAuthenticationTime(authenticators)`

Returns the Unix epoch timestamp in milliseconds (`number | null`) when the user last authenticated with one of `authenticators`. Returns `null` when there is no record or below Android 15 (API 35).

### `authenticate(options, signal?)`

Presents the system authentication dialog (`android.hardware.biometrics.BiometricPrompt`). Resolves with `{ authenticationType: 'biometric' | 'deviceCredential' }` on success, or rejects on cancellation, failure, or invalid options.

`options` fields:

| Field | Type | Description |
| --- | --- | --- |
| `title` | `string` | Required non-blank string; otherwise rejects with `TypeError` |
| `subtitle` | `string \| null` | Optional dialog subtitle |
| `description` | `string \| null` | Optional explanatory text |
| `negativeButtonText` | `string \| null` | Cancel button label; **required and non-empty** unless `'deviceCredential'` is in `allowedAuthenticators`, and **forbidden** when `'deviceCredential'` is included (both reject with `TypeError`) |
| `confirmationRequired` | `boolean` | Whether explicit confirmation is required after passive recognition (default `true`) |
| `allowedAuthenticators` | `BiometricAuthenticator[]` | Allowed authenticator types; defaults to `['biometricWeak']` |
| `activity` | `Activity \| null` | Host [`Activity`](activity.md); if omitted or `null`, uses the current foreground `Activity`, rejecting with `InvalidStateError` if none |
| `signal` | `AbortSignal \| null` | Optional [`AbortSignal`](abort-signal.md); can also be passed as the second parameter `signal` (which takes precedence) |

When authentication does not succeed, the returned `Promise` rejects with a [`DOMException`](dom-exception.md) carrying `.name` and `.code`:

| `err.name` | `err.code` | Meaning |
| --- | --- | --- |
| `'AbortError'` | `'canceled'` / `'userCanceled'` | Aborted via `AbortSignal`, canceled by the system, or dismissed/canceled by the user |
| `'NotAllowedError'` | `'noBiometrics'` / `'noDeviceCredential'` / `'notEnabledForApps'` | No biometrics or screen lock enrolled, or disabled for apps |
| `'NotSupportedError'` | `'hwNotPresent'` | No biometric hardware present |
| `'NotReadableError'` | `'hwUnavailable'` | Sensor hardware temporarily unavailable |
| `'OperationError'` | `'unableToProcess'` | Sensor could not process the input |
| `'TimeoutError'` | `'timeout'` | Authentication timed out |
| `'QuotaExceededError'` | `'noSpace'` | Insufficient storage space |
| `'SecurityError'` | `'lockout'` / `'lockoutPermanent'` / `'securityUpdateRequired'` / `'identityCheckNotActive'` | Locked out after too many attempts, security update needed, or Identity Check inactive |
| `'InvalidStateError'` | `'noForegroundActivity'` | No foreground `Activity` is available |
| `'UnknownError'` | `'unknown'` | Other error |

## Events

| Event | Event class | When dispatched |
| --- | --- | --- |
| `authhelp` | [`BiometricAuthHelpEvent`](biometric-auth-help-event.md) | The sensor provides recoverable guidance during authentication (e.g. finger moved too fast) |

## Examples

```js
application.addEventListener('activitycreate', (e) => {
  const activity = e.activity;
  const button = new TextView(activity);
  button.text = 'View balance';
  button.setTextSize(0, 48);
  button.setPadding(32, 80, 32, 32);

  const bm = application.biometricManager;
  bm.addEventListener('authhelp', (ev) => {
    console.log('Help:', ev.helpCode, ev.helpString);
  });

  button.addEventListener('click', async () => {
    const status = bm.canAuthenticate(['biometricWeak']);
    if (status !== 'success') {
      console.log('Biometrics unavailable', status);
      return;
    }
    try {
      const result = await bm.authenticate({
        title: 'Verify identity',
        subtitle: 'Confirm before viewing balance',
        negativeButtonText: 'Cancel',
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

## Corresponding Android API

| Java | JS |
| --- | --- |
| `context.getSystemService(BiometricManager.class)` | `application.biometricManager` |
| `bm.canAuthenticate(Authenticators.BIOMETRIC_WEAK)` | `bm.canAuthenticate(['biometricWeak'])` |
| `bm.getStrings(Authenticators.BIOMETRIC_STRONG \| Authenticators.DEVICE_CREDENTIAL)` | `bm.getStrings(['biometricStrong', 'deviceCredential'])` |
| `bm.getLastAuthenticationTime(Authenticators.BIOMETRIC_STRONG)` | `bm.getLastAuthenticationTime(['biometricStrong'])` |
| `new BiometricPrompt.Builder(activity)…build().authenticate(…)` | `bm.authenticate({ title, negativeButtonText, activity }, signal)` |
| `AuthenticationCallback.onAuthenticationHelp(helpCode, helpString)` | `bm.addEventListener('authhelp', …)` |

## See also

- [Authenticating with fingerprint, face, or screen lock](../guides/biometrics.md)
- [`BiometricAuthHelpEvent`](biometric-auth-help-event.md): event object for `authhelp`
- [`Application`](application.md): hosts `biometricManager`
- [`AbortSignal`](abort-signal.md): canceling the prompt programmatically
- [Configuring the app](../guides/project-config.md#declaring-permissions): declaring permissions in `nacre.config.json`
