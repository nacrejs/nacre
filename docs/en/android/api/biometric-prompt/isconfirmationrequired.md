---
type: reference
native: "android.hardware.biometrics.BiometricPrompt#isConfirmationRequired"
---

# `BiometricPrompt`: `isConfirmationRequired` property

The read-only **`isConfirmationRequired`** property says whether, after a hands-free authenticator such as the face recognizes the user, the user has to tap once more to confirm before the authentication counts.

A fingerprint needs the user to put a finger on the sensor, so the user always knows they are authenticating. The face is different: the system may recognize the user just because they are looking at the screen. Requiring confirmation keeps a mere glance at the screen from passing the authentication.

## Value

A boolean.

- Readable: yes. It reads the `isConfirmationRequired` given at creation, converted with `Boolean()`.
- Writable: no. Assigning to it throws `TypeError`.
- Default: `true`.
- `true`: after the face is recognized, a confirm button appears on the dialog, and the `Promise` from `authenticate()` fulfills only after the user taps it.
- `false`: recognizing the face is enough, and the dialog closes by itself. This is only a suggestion to the system: when the user has asked in the system settings to always confirm, the system still asks for confirmation.
- It has no effect on fingerprints or the screen lock.

Keep `true` for operations such as confirming a payment; for low-risk cases, such as confirming the identity again of a user who has just signed in, `false` is fine.

## Examples

```js
const quick = new BiometricPrompt({
  title: 'Unlock notes',
  negativeButtonText: 'Cancel',
  isConfirmationRequired: false,
});
const pay = new BiometricPrompt({ title: 'Confirm payment', negativeButtonText: 'Cancel' });
console.log(quick.isConfirmationRequired, pay.isConfirmationRequired);
```

**Result**: The console prints `false true`.

## Corresponding Android API

Set with `BiometricPrompt.Builder.setConfirmationRequired(boolean)`, read with `BiometricPrompt.isConfirmationRequired()`; both default to `true`.

## See also

- [`allowedAuthenticators`](allowedauthenticators.md): which authenticators are allowed
- [`BiometricPrompt()`](constructor.md)
