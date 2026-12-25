---
type: reference
native: "android.view.View#setContentSensitivity"
---

# `View`: `contentSensitivity` property

The **`contentSensitivity`** property says whether the content of the view is sensitive: passwords, verification codes, bank card numbers and the like, which shouldn't appear in a screen share or a screen recording. While the user shares or records the screen, the system hides what a sensitive view draws from the shared and recorded picture.

> **Note**: This property exists only from Android 15. On Android 11 to 14 views don't have it; check `'contentSensitivity' in View.prototype` before using it.

## Value

One of the strings below:

| Value | Effect |
| --- | --- |
| `'auto'` | The system decides; a password input field, for example, counts as sensitive |
| `'sensitive'` | Sensitive: hidden while the screen is shared or recorded |
| `'notSensitive'` | Not sensitive: the system no longer hides it by its own judgment |

- Readable: yes. What you read back is the name you wrote.
- Writable: yes. It can be written while the view is free, and takes effect once the view is put in an activity.
- Default: `'auto'`.
- Only JS changes it, so there is no change event.
- The system's own screen recorder doesn't hide them: the system's recorder is exempt from this protection (Pixel 6, Android 17).

### Invalid values

It doesn't throw. The console prints a warning listing all the available names, and the value doesn't change:

```
[Nacre] contentSensitivity has no value "secret"; expected one of: auto / sensitive / notSensitive, ignored
```

## Examples

```js
const otp = new TextView();
otp.text = 'Code 482913';
if ('contentSensitivity' in View.prototype) {
  otp.contentSensitivity = 'sensitive';
  console.log(otp.contentSensitivity);
}
```

**Result**: From Android 15 the console prints `sensitive`; on older systems it prints nothing.

## Corresponding Android API

`View.setContentSensitivity(int)` and `getContentSensitivity()`. `View.CONTENT_SENSITIVITY_SENSITIVE` is written `'sensitive'`, `CONTENT_SENSITIVITY_NOT_SENSITIVE` is written `'notSensitive'`, and `CONTENT_SENSITIVITY_AUTO` is written `'auto'`.

## See also

- [`accessibilityDataSensitive`](accessibilitydatasensitive.md): hide it from accessibility services other than the screen reader
- [`EditText`](../edit-text.md)
