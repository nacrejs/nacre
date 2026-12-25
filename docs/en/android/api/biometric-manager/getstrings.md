---
type: reference
native: "android.hardware.biometrics.BiometricManager#getStrings"
---

# `BiometricManager`: `getStrings()` method

The **`getStrings()`** method returns what the system calls the given authenticators: what a button should say, what to say when asking the user to authenticate, and what a settings entry should be called. Use it when the app makes its own button or settings entry such as "Sign in with fingerprint", so the wording matches the system's and follows the phone's language.

> **Note**: This method only exists from Android 12. On Android 11 it is missing; check `manager.getStrings !== undefined` before using it.

## Syntax

```
getStrings(authenticators)
```

### Parameters

**`authenticators`**

An array of authenticators, the same as for [`canAuthenticate()`](canauthenticate.md): `'biometricStrong'`, `'biometricWeak'`, `'deviceCredential'`, and from Android 16 also `'identityCheck'`. Other iterables (a `Set`, for example) work too; a string doesn't count.

### Return value

A frozen object with the three members below, each a string or `null`:

| Member | Meaning |
| --- | --- |
| `buttonLabel` | The text on a button that starts authentication when tapped |
| `promptMessage` | A line shown when asking the user to authenticate |
| `settingName` | The name of a settings entry that turns this kind of authentication on in the app |

- When the system can't give one of them, that one is `null`.
- The system picks the wording from the given authenticators, in the phone's language.
- Every call asks the system and returns a new object.

### Exceptions

The same as [`canAuthenticate()`](canauthenticate.md), with `getStrings` as the method name in the messages:

**`TypeError`**

- No argument: `Failed to execute 'getStrings' on 'BiometricManager': 1 argument required, but only 0 present.`
- `authenticators` is not an array or another iterable: `Failed to execute 'getStrings' on 'BiometricManager': authenticators: expected an array of authenticator names, got "biometricWeak"`
- A name isn't recognized: `Failed to execute 'getStrings' on 'BiometricManager': authenticators has no value "face"; expected one of: biometricStrong / biometricWeak / deviceCredential / identityCheck`
- `android.permission.USE_BIOMETRIC` isn't declared in `nacre.config.json`: `Failed to execute 'getStrings' on 'BiometricManager': "android.permission.USE_BIOMETRIC" is not declared in the App's manifest; add it to "permissions" in nacre.config.json`

**`RangeError`**

- `authenticators` is empty: `Failed to execute 'getStrings' on 'BiometricManager': authenticators: at least one authenticator name is required`

## Examples

### Use the system's wording on a button

```js
const manager = application.biometricManager;
const button = new TextView();
button.text = 'Verify your identity';
if (manager.getStrings !== undefined) {
  const strings = manager.getStrings(['biometricWeak', 'deviceCredential']);
  if (strings.buttonLabel !== null) button.text = strings.buttonLabel;
}
console.log(button.text);
```

**Effect**: From Android 12, `button` shows the button text the system gave, in the phone's language; on Android 11, or when the system can't give one, it shows `Verify your identity`. The console prints the button's text.

### See what all three are

```js
const manager = application.biometricManager;
if (manager.getStrings !== undefined) {
  const strings = manager.getStrings(['biometricStrong']);
  console.log(Object.isFrozen(strings), strings.buttonLabel, strings.promptMessage, strings.settingName);
}
```

**Result**: From Android 12, the console prints `true` first, followed by the three texts; any the system can't give are `null`.

## Corresponding Android API

`BiometricManager.getStrings(int authenticators)`, which returns a `BiometricManager.Strings` object whose three values are read with `getButtonLabel()`, `getPromptMessage()` and `getSettingName()`. Here it returns a frozen plain object whose three members are those values. For how authenticators are written, see [`canAuthenticate()`](canauthenticate.md#corresponding-android-api).

## See also

- [`canAuthenticate()`](canauthenticate.md): whether these authenticators can be used
- [`BiometricManager`](../biometric-manager.md)
