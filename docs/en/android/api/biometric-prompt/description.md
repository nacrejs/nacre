---
type: reference
native: "android.hardware.biometrics.BiometricPrompt#getDescription"
---

# `BiometricPrompt`: `description` property

The read-only **`description`** property is a longer explanation on the authentication dialog, such as which payment this authentication confirms.

## Value

A string or `null`.

- Readable: yes. It reads the `description` given at creation, converted with `String()`.
- Writable: no. Assigning to it throws `TypeError`.
- Default: `null`. It is `null` when not given at creation, or when given `null` or `undefined`.
- When it is `null` the dialog has no explanation; when it is a string, it appears below the title and subtitle.

## Examples

```js
const prompt = new BiometricPrompt({
  title: 'Confirm payment',
  description: 'Pay $128.00 to example.com',
  negativeButtonText: 'Cancel',
});
console.log(prompt.description);
```

**Result**: The console prints `Pay $128.00 to example.com`.

## Corresponding Android API

Set with `BiometricPrompt.Builder.setDescription()`, read with `BiometricPrompt.getDescription()`.

## See also

- [`title`](title.md), [`subtitle`](subtitle.md)
- [`BiometricPrompt()`](constructor.md)
