---
type: reference
native: android.hardware.biometrics.BiometricPrompt
status: partial
---

# `BiometricPrompt`

**`BiometricPrompt`** represents the system's authentication dialog: it asks the user to prove with a fingerprint, the face or the screen lock that they are the phone's owner. The system draws the dialog over the activity, and it looks the same whichever app shows it; the app only decides the title, subtitle, description, the text of the negative button that closes it, and which authenticators are allowed.

Create one with [`new BiometricPrompt()`](biometric-prompt/constructor.md); these options are fixed at creation and can't be changed afterwards. Creating it shows nothing. Calling [`authenticate()`](biometric-prompt/authenticate.md) shows the dialog over an activity ([`Activity`](activity.md)), and the `Promise` it returns fulfills when the user authenticates, and rejects when the user closes the dialog or can't be verified. The same `BiometricPrompt` can call `authenticate()` again and again, but shows only one dialog at a time.

Before calling `authenticate()`, the app must declare `android.permission.USE_BIOMETRIC` in `permissions` in `nacre.config.json`. Creating a `BiometricPrompt` doesn't need it.

**Inheritance**: [`EventTarget`](event-target.md) → `BiometricPrompt`

For checking whether the user can be verified first, and what to do when it doesn't succeed, see the guide [Authenticating the user with a fingerprint, the face or the screen lock](../guides/biometrics.md).

## Constructor

[`BiometricPrompt()`](biometric-prompt/constructor.md)

Creates a `BiometricPrompt` from an options object. `title` must be given; when the screen lock isn't allowed, `negativeButtonText` must be given too.

## Instance properties

All are read-only and read back the values given at creation; assigning to them throws `TypeError`.

| Property | Description |
| --- | --- |
| [`title`](biometric-prompt/title.md) <small>read-only</small> | The dialog's title |
| [`subtitle`](biometric-prompt/subtitle.md) <small>read-only</small> | A line below the title |
| [`description`](biometric-prompt/description.md) <small>read-only</small> | A longer explanation |
| [`negativeButtonText`](biometric-prompt/negativebuttontext.md) <small>read-only</small> | The text on the button that closes the dialog; `null` when the screen lock is allowed |
| [`allowedAuthenticators`](biometric-prompt/allowedauthenticators.md) <small>read-only</small> | Which authenticators are allowed |
| [`isConfirmationRequired`](biometric-prompt/isconfirmationrequired.md) <small>read-only</small> | Whether the user taps once more to confirm after the face is recognized |

## Instance methods

Also inherits [`addEventListener()`](event-target/addeventlistener.md), [`removeEventListener()`](event-target/removeeventlistener.md) and [`dispatchEvent()`](event-target/dispatchevent.md) from [`EventTarget`](event-target.md).

| Method | Description |
| --- | --- |
| [`authenticate()`](biometric-prompt/authenticate.md) | Shows the authentication dialog over an activity; fulfills when the user authenticates |

## Events

Dispatched on the `BiometricPrompt` while the dialog is showing:

| Event | Dispatched when |
| --- | --- |
| [`authenticationfailed`](biometric-prompt/authenticationfailed-event.md) | The user tried once and wasn't recognized; the dialog is still showing |
| [`authenticationhelp`](biometric-prompt/authenticationhelp-event.md) | While the sensor reads, the system tells the user what to do, such as holding the finger still |

## The negative button and the screen lock

The dialog always gives the user a way to leave without authenticating, one of these two:

- **The negative button**: when `allowedAuthenticators` doesn't include `'deviceCredential'`, `negativeButtonText` must be given. The dialog has a button with that text; when the user taps it, the `Promise` from `authenticate()` is rejected. Write the text as what the user can do next, such as "Use password", and send the user to the app's own password sign-in when the rejection arrives.
- **The screen lock**: when `allowedAuthenticators` includes `'deviceCredential'`, `negativeButtonText` can't be given. The dialog has an entry for switching to the screen lock, and entering the right PIN, pattern or password also counts as authenticating.

## Examples

### Verify the user's identity when a button is tapped

Starting from a blank app. First declare the permission in `nacre.config.json`:

```json
{
  "permissions": ["android.permission.USE_BIOMETRIC"]
}
```

Then in `main.js`, show the authentication dialog when the user taps a button:

```js
application.addEventListener('activitycreate', (e) => {
  const activity = e.activity;
  const prompt = new BiometricPrompt({
    title: 'Verify your identity',
    subtitle: 'Confirm it is you before viewing the balance',
    negativeButtonText: 'Use password',
  });
  const button = new TextView();
  button.text = 'View balance';
  button.textSize = 24;
  button.paddingTop = 80;
  button.paddingStart = 24;
  button.addEventListener('click', async () => {
    try {
      const result = await prompt.authenticate(activity);
      console.log('Verified', result.authenticationType);
    } catch (err) {
      if (!(err instanceof DOMException)) throw err;
      const cause = /** @type {BiometricPromptError | undefined} */ (err.cause);
      console.log('Not verified', err.name, cause === undefined ? '' : cause.code);
    }
  });
  activity.contentView = button;
});
```

**Effect**

- The user taps "View balance" and the system's authentication dialog appears, with a "Use password" button on it.
- When the user authenticates with an enrolled fingerprint, the dialog closes and the console prints `Verified biometric`.
- When the user taps "Use password", the dialog closes and the console prints `Not verified NotAllowedError negativeButton`.
- When the user presses the back key, the dialog closes and the console prints `Not verified NotAllowedError userCanceled`.

## Corresponding Android API

| Java | JS |
| --- | --- |
| `new BiometricPrompt.Builder(context).setTitle(t).setNegativeButton(text, executor, listener).build()` | `new BiometricPrompt({ title: t, negativeButtonText: text })` |
| `builder.setSubtitle(s)`, `builder.setDescription(d)` | `subtitle: s`, `description: d` |
| `builder.setAllowedAuthenticators(BIOMETRIC_STRONG \| DEVICE_CREDENTIAL)` | `allowedAuthenticators: ['biometricStrong', 'deviceCredential']` |
| `builder.setConfirmationRequired(false)` | `isConfirmationRequired: false` |
| `prompt.getTitle()` and so on | `prompt.title` and so on |
| `prompt.authenticate(cancellationSignal, executor, callback)` | `prompt.authenticate(activity, { signal })` |
| `cancellationSignal.cancel()` | `controller.abort()` |
| `callback.onAuthenticationSucceeded(result)` | The `Promise` fulfills with `{ authenticationType }` |
| `callback.onAuthenticationError(errorCode, errString)` | The `Promise` is rejected; the error's `cause.code` and `cause.message` |
| The negative button's `DialogInterface.OnClickListener` | The `Promise` is rejected with `cause.code` `'negativeButton'` |
| `callback.onAuthenticationFailed()` | The `authenticationfailed` event |
| `callback.onAuthenticationHelp(helpCode, helpString)` | The `authenticationhelp` event |

Java's `Builder` needs a `Context`; here no activity is needed at creation, only when the dialog is shown.

## See also

- [Authenticating the user with a fingerprint, the face or the screen lock](../guides/biometrics.md)
- [`BiometricManager`](biometric-manager.md): check first whether the user can be verified
- [`BiometricHelpEvent`](biometric-help-event.md): the event object of `authenticationhelp`
- [`AbortController`](abort-controller.md): closing the dialog from code
