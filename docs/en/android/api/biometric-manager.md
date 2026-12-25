---
type: reference
native: android.hardware.biometrics.BiometricManager
status: partial
---

# `BiometricManager`

**`BiometricManager`** represents this phone's ability to verify the user's identity: whether the app can currently use a fingerprint, the face or the screen lock to confirm that the user is the phone's owner, what the system calls these ways of authenticating, and when the user last authenticated. There is one for the whole app, available from [`application.biometricManager`](application/biometricmanager.md).

Biometrics means confirming who the user is from a physical trait; on Android that is the fingerprint and the face. The screen lock is the PIN, pattern or password the user unlocks the phone with. `BiometricManager` only answers "can the user be verified", and shows no UI; to actually ask the user to authenticate, show the system's authentication dialog with [`BiometricPrompt`](biometric-prompt.md).

Before calling the methods here, the app must declare `android.permission.USE_BIOMETRIC` in `permissions` in `nacre.config.json`. It is a normal permission: once declared, the app has it as soon as it is installed, with no need to ask the user. Without it, every method throws `TypeError`. Reading `application.biometricManager` itself doesn't need the permission.

**Inheritance**: [`EventTarget`](event-target.md) → `BiometricManager`

For how to ask the user to authenticate and what to do when it doesn't succeed, see the guide [Authenticating the user with a fingerprint, the face or the screen lock](../guides/biometrics.md).

## Constructor

It can't be created with `new`. `new BiometricManager()` throws `TypeError`. Use [`application.biometricManager`](application/biometricmanager.md); every read returns the same object.

## Instance methods

Methods that only exist on newer Android versions are missing on older systems (`'getStrings' in manager` is `false`); check before using them.

| Method | Description |
| --- | --- |
| [`canAuthenticate()`](biometric-manager/canauthenticate.md) | Whether these authenticators can be used now, and the reason when they can't |
| [`getStrings()`](biometric-manager/getstrings.md) | What the system calls these authenticators, for the app's own buttons and settings. From Android 12 |
| [`getLastAuthenticationTime()`](biometric-manager/getlastauthenticationtime.md) | When the user last authenticated successfully with these authenticators. From Android 15 |

## Events

None. The system doesn't tell the app when the user enrolls or removes a fingerprint, or sets or removes the screen lock. Call `canAuthenticate()` again when you need the answer, for example in the activity's [`resume`](activity/resume-event.md) event.

## Authenticators

Every method takes an array of authenticators. Listing several means any one of them will do.

| Name | Meaning |
| --- | --- |
| `'biometricStrong'` | Strong biometrics: a fingerprint or face the system rates as "strong" |
| `'biometricWeak'` | Any biometrics: "strong" and "weak" both count |
| `'deviceCredential'` | The screen lock: a PIN, pattern or password |
| `'identityCheck'` | Identity Check. From Android 16; on older systems this name throws `TypeError` |

Android sorts the fingerprint and face sensors on a phone into two classes, "strong" and "weak", by how well they resist spoofing. The phone decides which class each one is in; the app can't change it. To protect sensitive operations such as payments or viewing passwords, use `'biometricStrong'`.

Identity Check is a system setting from Android 16: once the user turns it on, when the phone is away from the trusted places the user set (home, for example), only strong biometrics can be used, and the screen lock can't be used instead.

## Examples

### Check whether it can be used, then ask the user to authenticate

Starting from a blank app. First declare the permission in `nacre.config.json`:

```json
{
  "permissions": ["android.permission.USE_BIOMETRIC"]
}
```

Then in `main.js`, put a button on the activity; when the user taps it, check whether a fingerprint or face can be used, and if so show the authentication dialog:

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
    const prompt = new BiometricPrompt({ title: 'Verify your identity', negativeButtonText: 'Cancel' });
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
- When one is enrolled, tapping "View balance" shows the system's authentication dialog, with a "Cancel" button on it.
- When the user authenticates with an enrolled fingerprint, the dialog closes and the console prints `Verified biometric`.
- When the user taps "Cancel" on the dialog, the console prints `Not verified NotAllowedError`.

## Corresponding Android API

| Java | JS |
| --- | --- |
| `context.getSystemService(BiometricManager.class)` | `application.biometricManager` |
| `bm.canAuthenticate(Authenticators.BIOMETRIC_WEAK)` | `bm.canAuthenticate(['biometricWeak'])` |
| `bm.getStrings(Authenticators.BIOMETRIC_STRONG \| Authenticators.DEVICE_CREDENTIAL)` | `bm.getStrings(['biometricStrong', 'deviceCredential'])` |
| `bm.getLastAuthenticationTime(Authenticators.BIOMETRIC_STRONG)` | `bm.getLastAuthenticationTime(['biometricStrong'])` (on the same clock as `performance.now()`) |

In Java the authenticators are `Authenticators` integer constants combined with bitwise OR; here they are an array of names. Without `USE_BIOMETRIC` declared, Java throws `SecurityException`; here `TypeError` is thrown on the spot.

## See also

- [Authenticating the user with a fingerprint, the face or the screen lock](../guides/biometrics.md)
- [`BiometricPrompt`](biometric-prompt.md): the system's authentication dialog
- [`Application`](application.md): `biometricManager` is attached to it
- [Configuring the app](../guides/project-config.md#declaring-permissions): declaring permissions in `nacre.config.json`
