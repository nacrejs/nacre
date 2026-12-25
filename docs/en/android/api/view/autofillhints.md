---
type: reference
native: "android.view.View#setAutofillHints"
---

# `View`: `autofillHints` property

The **`autofillHints`** property tells the autofill service what this view holds: a username, a password, an email address, an address, and so on.

An autofill service is a program the user picks in the system settings, such as a password manager. It remembers what the user has entered; when the user taps into a text field it offers suggestions, and when the user picks one it fills it in for them. See [`AutofillManager`](../autofill-manager.md).

## Value

An array of strings.

- Readable: yes. What you read back is the names you wrote, as a frozen copy: changing the original array afterwards doesn't affect it. To change it, write the whole value again.
- Writable: yes. It can be written while the view is free; when the view is put in an activity, it is handed to the system.
- Default: `[]`, no hints; the service works out by itself what the view is. Writing `[]` back does the same.
- Other iterable objects (such as a `Set`) work too. Each item is first converted to a string with `String()`.
- A view can have several names. For example, an account can be an email address: `['username', 'emailAddress']`.
- Any non-empty string is accepted, with no warning.

The names Android defines:

| Name | The view holds |
| --- | --- |
| `'username'` | The username for signing in |
| `'password'` | A password |
| `'emailAddress'` | An email address |
| `'name'` | A person's name |
| `'phone'` | A phone number |
| `'postalAddress'` | A postal address |
| `'postalCode'` | A postal code |
| `'creditCardNumber'` | A credit card number |
| `'creditCardSecurityCode'` | A credit card's security code: the three or four digits on the back of the card |
| `'creditCardExpirationDate'` | A credit card's expiration date, the whole date in one text field |
| `'creditCardExpirationDay'` | The day of a credit card's expiration date |
| `'creditCardExpirationMonth'` | The month of a credit card's expiration date |
| `'creditCardExpirationYear'` | The year of a credit card's expiration date |

- Autofill services also understand other names, such as the ones AndroidX defines: `'newPassword'` (a new password set when signing up or changing the password) and `'smsOTPCode'` (a verification code sent by SMS). Whether a service understands a name is up to the service.
- Writing it on a view the service doesn't look at has no use; see [`importantForAutofill`](importantforautofill.md).

### Invalid values

- Neither an array nor another iterable object, such as a string, `null`, or `undefined`: throws `TypeError`, for example `autofillHints: expected an array of strings, got "username"`. A single name must also be written as an array: `['username']`.
- An item is an empty string: throws `TypeError`: `autofillHints: a hint cannot be an empty string`.

After a throw the value doesn't change.

## Examples

```js
const account = new EditText();
account.autofillHints = ['username', 'emailAddress'];
const password = new EditText();
password.inputType = 'password';
password.autofillHints = ['password'];
console.log(JSON.stringify(account.autofillHints), Object.isFrozen(account.autofillHints));
```

**Result**: The console prints `["username","emailAddress"] true`. Once the two text fields are put in an activity, the service knows which one takes the account and which one takes the password.

```js
const field = new EditText();
const hints = ['postalAddress'];
field.autofillHints = hints;
hints.push('postalCode');
console.log(field.autofillHints.length);
```

**Result**: The console prints `1`. Changing `hints` after writing it doesn't change `autofillHints`.

## Corresponding Android API

`View.setAutofillHints(String...)` and `getAutofillHints()`. Constants such as `View.AUTOFILL_HINT_PASSWORD` have strings such as `'password'` as their values; here you write the strings directly. With no hints, Java's `getAutofillHints()` returns `null`; here it reads `[]`. To clear the hints, write `[]`; writing `null` throws `TypeError`.

## See also

- [`importantForAutofill`](importantforautofill.md): whether the service looks at this view
- [`AutofillManager`](../autofill-manager.md): whether a fill was completed or abandoned
- [`inputType`](../edit-text/inputtype.md): the kind of input in a text field
- [Build a text field](../../guides/text-input.md#build-a-form)
