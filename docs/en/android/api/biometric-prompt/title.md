---
type: reference
native: "android.hardware.biometrics.BiometricPrompt#getTitle"
---

# `BiometricPrompt`: `title` property

The read-only **`title`** property is the authentication dialog's title: it tells the user why they are asked to authenticate, such as "Verify your identity" or "Confirm payment".

## Value

A string, not empty.

- Readable: yes. It reads the `title` given at creation, converted with `String()`: giving `5` reads `'5'`.
- Writable: no. Assigning to it throws `TypeError`. It can't change after creation; to use another title, create a new `BiometricPrompt`.
- No default: it must be given at creation; see the [constructor](constructor.md).
- When the dialog is shown, it appears at the top of the dialog.

## Examples

```js
const prompt = new BiometricPrompt({ title: 'Confirm payment', negativeButtonText: 'Cancel' });
console.log(prompt.title);
```

**Result**: The console prints `Confirm payment`.

## Corresponding Android API

Set with `BiometricPrompt.Builder.setTitle()`, read with `BiometricPrompt.getTitle()`. Java's `getTitle()` returns a `CharSequence`; here it is a string.

## See also

- [`subtitle`](subtitle.md), [`description`](description.md): the other two pieces of text on the dialog
- [`BiometricPrompt()`](constructor.md)
