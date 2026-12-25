---
type: reference
native: "android.hardware.biometrics.BiometricPrompt.AuthenticationCallback#onAuthenticationFailed"
---

# `BiometricPrompt`: `authenticationfailed` event

The **`authenticationfailed`** event is dispatched while the authentication dialog is showing, when the user tried once and wasn't recognized: for example, the finger on the sensor isn't an enrolled one. The dialog stays, the user can try again, and the `Promise` returned by [`authenticate()`](authenticate.md) has no result yet.

## Syntax

```
prompt.addEventListener('authenticationfailed', (event) => { })
```

## Event object

[`Event`](../event.md). `target` is this `BiometricPrompt`; it can't be canceled and carries no other data.

## When it is dispatched

- After `authenticate()` is called and while the dialog is showing, when one try of the user isn't recognized.
- Only before the `Promise` returned by `authenticate()` fulfills or rejects; once there is a result, it is no longer dispatched.
- It is dispatched a little later, not at the moment the system reports it: the synchronous code that is running finishes first, then the event arrives.
- After too many failures, the system locks biometrics for a while: the dialog closes and the `Promise` is rejected with `name` `'NotAllowedError'` and `cause.code` `'lockout'`.
- Listeners can be added before or after calling `authenticate()`; after `removeEventListener` they no longer receive it.

## Examples

### Count the failures

```js
/** @param {Activity} activity */
async function unlock(activity) {
  const prompt = new BiometricPrompt({ title: 'Unlock', negativeButtonText: 'Cancel' });
  let failures = 0;
  prompt.addEventListener('authenticationfailed', () => {
    failures += 1;
    console.log('Not recognized, try', failures);
  });
  try {
    await prompt.authenticate(activity);
    console.log('Verified after', failures, 'failures');
  } catch (err) {
    if (err instanceof DOMException) console.log('Not verified', err.name);
  }
}
```

**Effect**: Calling `unlock(activity)` shows the dialog. When the user first presses a finger that isn't enrolled, the console prints `Not recognized, try 1`; with an enrolled finger next, it prints `Verified after 1 failures`.

## Corresponding Android API

`BiometricPrompt.AuthenticationCallback.onAuthenticationFailed()`. Java calls it on the callback object passed to `authenticate()`; here it is an event on the `BiometricPrompt`.

## See also

- [`authenticate()`](authenticate.md)
- [`authenticationhelp`](authenticationhelp-event.md): the hints the system gives while the sensor reads
