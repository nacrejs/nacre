---
type: reference
native: "android.hardware.biometrics.BiometricPrompt#getAllowedAuthenticators"
---

# `BiometricPrompt`: `allowedAuthenticators` property

The read-only **`allowedAuthenticators`** property is which authenticators the authentication dialog lets the user use. When the user passes with any one of them, the `Promise` from [`authenticate()`](authenticate.md) fulfills.

## Value

An array of authenticator names, frozen, with at least one item, each name once, in the order given at creation:

| Name | Meaning |
| --- | --- |
| `'biometricStrong'` | Strong biometrics: a fingerprint or face the system rates as "strong" |
| `'biometricWeak'` | Any biometrics: "strong" and "weak" both count |
| `'deviceCredential'` | The screen lock: a PIN, pattern or password |
| `'identityCheck'` | Identity Check. From Android 16 |

For what each name means in detail, see [`BiometricManager`](../biometric-manager.md#authenticators).

- Readable: yes. Every read returns the same array.
- Writable: no. Assigning to it throws `TypeError`; the array is frozen, so changing its items throws `TypeError` too.
- Default: `['biometricWeak']`.
- With `'deviceCredential'`, [`negativeButtonText`](negativebuttontext.md) is `null` and the dialog has an entry for switching to the screen lock; when the user enters the right screen lock, the `authenticationType` that `authenticate()` fulfills with is `'deviceCredential'`.
- When it lists authenticators the phone can't use (for example no fingerprint is enrolled), the `Promise` from `authenticate()` is rejected with `name` `'NotSupportedError'`. Before showing the dialog, you can ask [`canAuthenticate()`](../biometric-manager/canauthenticate.md) with the same array.

## Examples

```js
const prompt = new BiometricPrompt({
  title: 'Confirm payment',
  allowedAuthenticators: ['biometricStrong', 'deviceCredential', 'biometricStrong'],
});
console.log(prompt.allowedAuthenticators.join(','), Object.isFrozen(prompt.allowedAuthenticators));
const ready = application.biometricManager.canAuthenticate(prompt.allowedAuthenticators);
console.log(ready);
```

**Result**: The console first prints `biometricStrong,deviceCredential true`: a repeated name is kept once. Then it prints whether these two authenticators can be used now, for example `success`.

## Corresponding Android API

Set with `BiometricPrompt.Builder.setAllowedAuthenticators(int)`, read with `BiometricPrompt.getAllowedAuthenticators()`. In Java it is an integer combining `Authenticators.BIOMETRIC_STRONG`, `BIOMETRIC_WEAK`, `DEVICE_CREDENTIAL` and `IDENTITY_CHECK` with bitwise OR; here it is an array of names.

## See also

- [`negativeButtonText`](negativebuttontext.md)
- [`BiometricManager.canAuthenticate()`](../biometric-manager/canauthenticate.md)
- [`BiometricPrompt()`](constructor.md)
