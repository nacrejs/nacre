---
type: reference
native: "android.hardware.biometrics.BiometricPrompt#getNegativeButtonText"
---

# `BiometricPrompt`: `negativeButtonText` property

The read-only **`negativeButtonText`** property is the text on the authentication dialog's negative button, the button that closes it. Tapping it means the user doesn't want to use biometrics, and the `Promise` from [`authenticate()`](authenticate.md) is rejected.

## Value

A string or `null`.

- Readable: yes. It reads the `negativeButtonText` given at creation, converted with `String()`.
- Writable: no. Assigning to it throws `TypeError`.
- No default; it depends on [`allowedAuthenticators`](allowedauthenticators.md):
  - Without `'deviceCredential'`, it must be given at creation and reads a non-empty string.
  - With `'deviceCredential'`, it can't be given at creation and reads `null`. The dialog then has no negative button, and has an entry for switching to the screen lock.

When the user taps the negative button:

- The dialog closes and the `Promise` from `authenticate()` is rejected with a `DOMException` whose `name` is `'NotAllowedError'`.
- The error's `cause.code` is `'negativeButton'`, and `cause.message` is `The user pressed the negative button`.

Write the button text as what the user can do next, such as "Use password": when the app receives the `'negativeButton'` rejection, it switches to its own password sign-in.

## Examples

```js
/** @param {Activity} activity */
async function signIn(activity) {
  const prompt = new BiometricPrompt({ title: 'Sign in', negativeButtonText: 'Use password' });
  try {
    await prompt.authenticate(activity);
    console.log('Signed in');
  } catch (err) {
    if (!(err instanceof DOMException)) throw err;
    const cause = /** @type {BiometricPromptError | undefined} */ (err.cause);
    if (cause !== undefined && cause.code === 'negativeButton') console.log('Show password sign-in');
  }
}
```

**Effect**: Calling `signIn(activity)` shows the dialog; when the user taps "Use password", the console prints `Show password sign-in`.

## Corresponding Android API

Set with `BiometricPrompt.Builder.setNegativeButton(text, executor, listener)`, read with `BiometricPrompt.getNegativeButtonText()`. Java calls `listener` when the user taps the button; here there is no listener, and the `Promise` from `authenticate()` is rejected with `cause.code` `'negativeButton'`. Java doesn't allow a negative button together with `DEVICE_CREDENTIAL` and throws `IllegalArgumentException` in `build()`; here `TypeError` is thrown at creation.

## See also

- [`allowedAuthenticators`](allowedauthenticators.md): whether it includes `'deviceCredential'` decides whether this button exists
- [`authenticate()`](authenticate.md): all the reasons for a rejection
- [`BiometricPrompt()`](constructor.md)
