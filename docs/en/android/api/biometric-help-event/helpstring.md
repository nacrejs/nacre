---
type: reference
native: "android.hardware.biometrics.BiometricPrompt.AuthenticationCallback#onAuthenticationHelp"
---

# `BiometricHelpEvent`: `helpString` property

The read-only **`helpString`** property is a line the system gives the user: it tells the user what to do, in the phone's language.

## Value

A string.

- Read-only. Assigning to it throws `TypeError`.
- In events the runtime dispatches, it is the system's own words; `''` when the system gave none.
- When creating one with [`new`](constructor.md) without it, it is `''`; given `null`, it is `''` too.
- To do different things in different cases, look at [`helpCode`](helpcode.md), not at this line: it changes with the phone's language.

## Examples

```js
const status = new TextView();
const prompt = new BiometricPrompt({ title: 'Unlock', negativeButtonText: 'Cancel' });
prompt.addEventListener('authenticationhelp', (e) => {
  if (e.helpString !== '') status.text = e.helpString;
});
prompt.dispatchEvent(new BiometricHelpEvent('authenticationhelp', { helpCode: 'acquiredPartial', helpString: 'Cover the whole sensor with your finger' }));
console.log(status.text);
```

**Result**: The console prints `Cover the whole sensor with your finger`.

## Corresponding Android API

The `helpString` parameter of `AuthenticationCallback.onAuthenticationHelp()`. Java gives a `CharSequence`; here it is a string.

## See also

- [`helpCode`](helpcode.md)
- [`BiometricHelpEvent`](../biometric-help-event.md)
