---
type: reference
native: "android.view.View#setAccessibilityDataSensitive"
---

# `View`: `accessibilityDataSensitive` property

The **`accessibilityDataSensitive`** property says whether the content in this view is hidden from accessibility services other than the screen reader. Besides the screen reader (TalkBack), other accessibility services may be on the phone (such as a password manager), and they can also read the content of the interface. Use it to keep them from sensitive content such as passwords and bank card numbers.

> **Note**: This property exists only from Android 14. On Android 11 to 13 views don't have it; check `'accessibilityDataSensitive' in View.prototype` before using it.

## Value

One of the strings below:

| Value | Effect |
| --- | --- |
| `'auto'` | The system decides |
| `'yes'` | Hidden from accessibility services other than the screen reader |
| `'no'` | Every accessibility service can read it |

- Readable: yes.
- Writable: yes. It can be written while the view is free; when the view is put in an activity, it is handed to the system.
- Default: `'auto'`.

### Invalid values

It doesn't throw. The console prints a warning listing all the available names, and the value doesn't change:

```
[Nacre] accessibilityDataSensitive has no value "secret"; expected one of: auto / yes / no, ignored
```

## Examples

```js
const cardNumber = new EditText();
if ('accessibilityDataSensitive' in View.prototype) {
  cardNumber.accessibilityDataSensitive = 'yes';
  console.log(cardNumber.accessibilityDataSensitive);
}
```

**Result**: From Android 14 the console prints `yes`; on older systems it prints nothing.

## Corresponding Android API

`View.setAccessibilityDataSensitive(int)`. `View.ACCESSIBILITY_DATA_SENSITIVE_YES` is written `'yes'`, and the others likewise. Java has only the computed `isAccessibilityDataSensitive()`; here, what you read back is one of the three values you wrote.

## See also

- [Make the screen reader read your interface correctly](../../guides/accessibility.md)
