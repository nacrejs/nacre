---
type: reference
---

# `BiometricAuthHelpEvent`

**`BiometricAuthHelpEvent`** is the event object for the [`authhelp`](biometric-manager.md#events) event on [`BiometricManager`](biometric-manager.md), carrying recoverable sensor guidance provided by the system during biometric capture (such as moving a finger too fast or cleaning the sensor).

**Inheritance**: [`Event`](event.md) → `BiometricAuthHelpEvent`

## Constructor

```js
new BiometricAuthHelpEvent(type, init?)
```

- `type`: event type string (typically `'authhelp'`).
- `init`: optional object with `helpCode` and `helpString`.

## Instance properties

Also inherits properties from [`Event`](event.md). The following properties are read-only:

| Property | Type | Description |
| --- | --- | --- |
| `helpCode` <small>read-only</small> | `BiometricHelpCode` | Help code: `'acquiredGood'`, `'acquiredPartial'`, `'acquiredInsufficient'`, `'acquiredImagerDirty'`, `'acquiredTooSlow'`, `'acquiredTooFast'`, or `'acquiredVendor'` |
| `helpString` <small>read-only</small> | `string` | Localized help message from the system |

## Examples

```js
const bm = application.biometricManager;
bm.addEventListener('authhelp', (e) => {
  console.log(e instanceof BiometricAuthHelpEvent, e.helpCode, e.helpString);
});
bm.dispatchEvent(new BiometricAuthHelpEvent('authhelp', {
  helpCode: 'acquiredTooFast',
  helpString: 'Finger moved too fast',
}));
```

## Corresponding Android API

Corresponds to the parameters of `BiometricPrompt.AuthenticationCallback.onAuthenticationHelp(int helpCode, CharSequence helpString)`.

## See also

- [`BiometricManager`](biometric-manager.md)
- [Authenticating with fingerprint, face, or screen lock](../guides/biometrics.md)
