---
type: reference
native: "android.hardware.biometrics.BiometricPrompt.Builder#build"
---

# `BiometricPrompt()` constructor

The **`BiometricPrompt()`** constructor creates a [`BiometricPrompt`](../biometric-prompt.md) from an options object. Creating it shows no dialog and asks the system nothing, so it needs no permission and doesn't have to wait for an activity.

## Syntax

```
new BiometricPrompt({ title, negativeButtonText })
new BiometricPrompt({ title, subtitle, description, negativeButtonText, allowedAuthenticators, isConfirmationRequired })
```

### Parameters

**`options.title`**

Required. The dialog's title; corresponds to [`title`](title.md). Converted to a string with `String()`, and the result can't be the empty string; `null` counts as the empty string.

**`options.subtitle`**

Optional. A line below the title; corresponds to [`subtitle`](subtitle.md). Converted to a string with `String()`; `null` and `undefined` give `null`. Defaults to `null`.

**`options.description`**

Optional. A longer explanation; corresponds to [`description`](description.md). Converted the same way as `subtitle`. Defaults to `null`.

**`options.negativeButtonText`**

The text on the button that closes the dialog; corresponds to [`negativeButtonText`](negativebuttontext.md). Converted to a string with `String()`; `null` and `undefined` count as not given.

- Required, and not the empty string, when `allowedAuthenticators` doesn't include `'deviceCredential'`.
- Can't be given when `allowedAuthenticators` includes `'deviceCredential'`.

**`options.allowedAuthenticators`**

Optional. Which authenticators are allowed; corresponds to [`allowedAuthenticators`](allowedauthenticators.md). An array, each item one of the names below; other iterables (a `Set`, for example) work too, a string doesn't count. A name listed twice counts once. Defaults to `['biometricWeak']`.

| Name | Meaning |
| --- | --- |
| `'biometricStrong'` | Strong biometrics: a fingerprint or face the system rates as "strong" |
| `'biometricWeak'` | Any biometrics: "strong" and "weak" both count |
| `'deviceCredential'` | The screen lock: a PIN, pattern or password |
| `'identityCheck'` | Identity Check. From Android 16 |

For what each name means in detail, see [`BiometricManager`](../biometric-manager.md#authenticators).

**`options.isConfirmationRequired`**

Optional. Whether, after a hands-free authenticator such as the face recognizes the user, the user taps once more to confirm; corresponds to [`isConfirmationRequired`](isconfirmationrequired.md). Converted with `Boolean()`. Defaults to `true`.

Members whose value is `undefined` count as not given.

### Return value

The new `BiometricPrompt`.

### Exceptions

**`TypeError`**

- No argument: `Failed to construct 'BiometricPrompt': 1 argument required, but only 0 present.`
- The argument is not an object, for example a string: `Failed to construct 'BiometricPrompt': options must be an object, got "x"`
- `title` is missing, or the argument is `null`: `Failed to construct 'BiometricPrompt': options.title is required`
- `title` is the empty string or `null`: `Failed to construct 'BiometricPrompt': options.title is empty`
- `allowedAuthenticators` is not an array or another iterable: `Failed to construct 'BiometricPrompt': options.allowedAuthenticators: expected an array of authenticator names, got "biometricWeak"`
- `allowedAuthenticators` has a name that isn't recognized: `Failed to construct 'BiometricPrompt': options.allowedAuthenticators has no value "iris"; expected one of: biometricStrong / biometricWeak / deviceCredential / identityCheck`. Android 15 and earlier have no `'identityCheck'`: writing it throws this error too, and it is not among the names listed.
- The screen lock isn't allowed, and `negativeButtonText` is missing or the empty string: `Failed to construct 'BiometricPrompt': options.negativeButtonText is required unless 'deviceCredential' is allowed`
- The screen lock is allowed, and `negativeButtonText` is given: `Failed to construct 'BiometricPrompt': options.negativeButtonText cannot be set when 'deviceCredential' is allowed`
- Called as a function, without `new`.

**`RangeError`**

- `allowedAuthenticators` is empty: `Failed to construct 'BiometricPrompt': options.allowedAuthenticators: at least one authenticator name is required`

## Examples

### Biometrics only

```js
const prompt = new BiometricPrompt({ title: 'Verify your identity', negativeButtonText: 'Cancel' });
console.log(prompt.subtitle, prompt.description, prompt.allowedAuthenticators.join(','), prompt.isConfirmationRequired);
```

**Result**: The console prints `null null biometricWeak true`.

### Either biometrics or the screen lock

```js
const prompt = new BiometricPrompt({
  title: 'Confirm payment',
  description: 'Pay $128.00 to example.com',
  allowedAuthenticators: ['biometricStrong', 'deviceCredential'],
  isConfirmationRequired: true,
});
console.log(prompt.negativeButtonText);
```

**Result**: The console prints `null`. The dialog it shows has no negative button, and has an entry for switching to the screen lock.

### Invalid values

```js
try {
  new BiometricPrompt({ title: 'Verify your identity' });
} catch (err) {
  console.log(err instanceof TypeError);
}
```

**Result**: The console prints `true`: without the screen lock allowed, `negativeButtonText` must be given.

## Corresponding Android API

`new BiometricPrompt.Builder(context)`, then `setTitle()`, `setSubtitle()`, `setDescription()`, `setNegativeButton(text, executor, listener)`, `setAllowedAuthenticators()`, `setConfirmationRequired()`, and finally `build()`. Here one options object covers all of it, with no `context`; the negative button takes no listener, and when the user taps it the `Promise` from [`authenticate()`](authenticate.md) is rejected. Java checks the title and the negative button in `build()` and throws `IllegalArgumentException`; here `TypeError` is thrown on the spot at creation.

## See also

- [`BiometricPrompt`](../biometric-prompt.md)
- [`authenticate()`](authenticate.md): show the dialog
- [`BiometricManager.canAuthenticate()`](../biometric-manager/canauthenticate.md): whether these authenticators can be used
