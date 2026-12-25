---
type: reference
native: "android.hardware.biometrics.BiometricPrompt#getSubtitle"
---

# `BiometricPrompt`: `subtitle` property

The read-only **`subtitle`** property is the line below the title on the authentication dialog, such as "Confirm it is you before viewing the balance".

## Value

A string or `null`.

- Readable: yes. It reads the `subtitle` given at creation, converted with `String()`: giving `5` reads `'5'`.
- Writable: no. Assigning to it throws `TypeError`.
- Default: `null`. It is `null` when not given at creation, or when given `null` or `undefined`.
- When it is `null` the dialog has no such line; when it is a string, it appears below the title.

## Examples

```js
const prompt = new BiometricPrompt({
  title: 'Verify your identity',
  subtitle: 'Confirm it is you before viewing the balance',
  negativeButtonText: 'Cancel',
});
const plain = new BiometricPrompt({ title: 'Verify your identity', negativeButtonText: 'Cancel' });
console.log(prompt.subtitle, plain.subtitle);
```

**Result**: The console prints `Confirm it is you before viewing the balance null`.

## Corresponding Android API

Set with `BiometricPrompt.Builder.setSubtitle()`, read with `BiometricPrompt.getSubtitle()`. When it isn't set, Java's `getSubtitle()` is `null` too.

## See also

- [`title`](title.md), [`description`](description.md)
- [`BiometricPrompt()`](constructor.md)
