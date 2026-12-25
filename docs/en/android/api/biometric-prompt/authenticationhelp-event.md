---
type: reference
native: "android.hardware.biometrics.BiometricPrompt.AuthenticationCallback#onAuthenticationHelp"
---

# `BiometricPrompt`: `authenticationhelp` event

The **`authenticationhelp`** event is dispatched while the authentication dialog is showing and the sensor reads, when the system wants to tell the user what to do: for example, only part of the finger touched the sensor, the finger moved too fast, or the sensor is dirty. The dialog stays, and the user can try again after doing as told.

## Syntax

```
prompt.addEventListener('authenticationhelp', (event) => { })
```

## Event object

[`BiometricHelpEvent`](../biometric-help-event.md). `target` is this `BiometricPrompt`; it can't be canceled. It carries two fields:

| Field | Meaning |
| --- | --- |
| [`helpCode`](../biometric-help-event/helpcode.md) | What happened, for example `'acquiredPartial'` (only part of the finger touched) |
| [`helpString`](../biometric-help-event/helpstring.md) | A line the system gives the user, in the phone's language |

## When it is dispatched

- After `authenticate()` is called and while the dialog is showing, when what the sensor read isn't good enough and the system gives a hint.
- Only before the `Promise` returned by `authenticate()` fulfills or rejects; once there is a result, it is no longer dispatched.
- It is dispatched a little later, not at the moment the system reports it: the synchronous code that is running finishes first, then the event arrives.
- The system's dialog shows this line itself, so the app doesn't need to show it again.
- Listeners can be added before or after calling `authenticate()`; after `removeEventListener` they no longer receive it.

## Examples

### Log the system's hints

```js
/** @param {Activity} activity */
async function unlock(activity) {
  const prompt = new BiometricPrompt({ title: 'Unlock', negativeButtonText: 'Cancel' });
  prompt.addEventListener('authenticationhelp', (e) => {
    console.log(e.helpCode, e.helpString);
  });
  try {
    await prompt.authenticate(activity);
  } catch (err) {
    if (err instanceof DOMException) console.log('Not verified', err.name);
  }
}
```

**Effect**: Calling `unlock(activity)` shows the dialog. When the user's finger only touches a corner of the sensor, the console prints `acquiredPartial` and the line the system gave.

## Corresponding Android API

`BiometricPrompt.AuthenticationCallback.onAuthenticationHelp(int helpCode, CharSequence helpString)`. Java calls it on the callback object passed to `authenticate()`; here it is an event on the `BiometricPrompt`, and the two parameters are the event object's `helpCode` and `helpString`.

## See also

- [`BiometricHelpEvent`](../biometric-help-event.md)
- [`authenticate()`](authenticate.md)
- [`authenticationfailed`](authenticationfailed-event.md): one try wasn't recognized
