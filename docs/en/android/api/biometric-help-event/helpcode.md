---
type: reference
native: "android.hardware.biometrics.BiometricPrompt.AuthenticationCallback#onAuthenticationHelp"
---

# `BiometricHelpEvent`: `helpCode` property

The read-only **`helpCode`** property says what happened while the sensor read; the app uses it to decide whether to give the user extra guidance.

## Value

A string, one of these names:

| Value | Meaning |
| --- | --- |
| `'acquiredGood'` | The image read was good |
| `'acquiredPartial'` | Only part of the finger was read; the finger should cover the sensor |
| `'acquiredInsufficient'` | The image is too blurry to read: the finger may be too dry or too wet, or the sensor dirty |
| `'acquiredImagerDirty'` | There is dirt on the sensor; it should be wiped clean |
| `'acquiredTooSlow'` | The finger moved too slowly. Only for sensors you swipe across |
| `'acquiredTooFast'` | The finger moved, or was lifted, too fast |
| `'acquiredVendor'` | A hint defined by the phone's maker; see [`helpString`](helpstring.md). Hints from an Android newer than this runtime are this too |

- Read-only. Assigning to it throws `TypeError`.
- It must be given when creating one with [`new`](constructor.md); there is no default.

## Examples

```js
/** @param {BiometricPrompt} prompt */
function watchSensor(prompt) {
  prompt.addEventListener('authenticationhelp', (e) => {
    if (e.helpCode === 'acquiredImagerDirty') console.log('Wipe the fingerprint sensor first');
  });
}
const prompt = new BiometricPrompt({ title: 'Unlock', negativeButtonText: 'Cancel' });
watchSensor(prompt);
prompt.dispatchEvent(new BiometricHelpEvent('authenticationhelp', { helpCode: 'acquiredImagerDirty' }));
```

**Result**: The console prints `Wipe the fingerprint sensor first`. The last line dispatches the event yourself; once the dialog is really shown, the same line is printed when the system reports a dirty sensor.

## Corresponding Android API

The `helpCode` parameter of `AuthenticationCallback.onAuthenticationHelp()`: Java uses integer constants such as `BiometricPrompt.BIOMETRIC_ACQUIRED_GOOD`; here they are camel-case names without the `BIOMETRIC_` prefix, so `BIOMETRIC_ACQUIRED_IMAGER_DIRTY` is `'acquiredImagerDirty'`. Codes defined by the phone's maker and codes the runtime doesn't know are all `'acquiredVendor'`.

## See also

- [`helpString`](helpstring.md): the line the system gives the user
- [`authenticationhelp`](../biometric-prompt/authenticationhelp-event.md)
- [`BiometricHelpEvent`](../biometric-help-event.md)
