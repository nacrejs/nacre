---
type: reference
native: android.view.autofill.AutofillManager
status: partial
---

# `AutofillManager`

**`AutofillManager`** represents an activity's autofill: reading whether autofill is available and turned on, telling the system that a fill was completed or abandoned, and asking the autofill service for suggestions right away when the user asks for them.

An autofill service is a program the user picks in the system settings, such as a password manager. It remembers the accounts, passwords, addresses, and credit cards the user has entered; when the user taps into a text field it offers suggestions, and when the user picks one it fills it in for them. When a fill is completed, it offers to save what the user newly entered.

When the user taps into a text field on the activity that the service looks at, the system starts a fill by itself and hands the form on the activity to the service. Tell the service what each text field holds with the view's [`autofillHints`](view.md); whether the service looks at a view is decided by the view's [`importantForAutofill`](view.md).

Each activity has one, which you get from the activity's [`autofillManager`](activity.md).

**Inheritance**: `AutofillManager` doesn't inherit from any other class.

## Constructor

Can't be created with `new`. `new AutofillManager()` throws `TypeError: Illegal constructor: AutofillManager is created by the system, not by new`. Use the activity's [`autofillManager`](activity.md); for the same activity every read gives the same object.

## Instance properties

| Property | Description |
| --- | --- |
| [`isEnabled`](autofill-manager/isenabled.md) <small>read-only</small> | Whether autofill is on for this app |
| [`hasEnabledAutofillServices`](autofill-manager/hasenabledautofillservices.md) <small>read-only</small> | Whether this app itself is the autofill service the user picked |
| [`isAutofillSupported`](autofill-manager/isautofillsupported.md) <small>read-only</small> | Whether this phone supports autofill |

None of the three values has a change event: Android doesn't announce that they changed. The user may change them in the system settings; when they come back to the app the activity dispatches [`resume`](activity.md), so read them again there.

## Instance methods

| Method | Description |
| --- | --- |
| [`commit()`](autofill-manager/commit.md) | Ends this fill as completed: the service may offer to save what was entered |
| [`cancel()`](autofill-manager/cancel.md) | Ends this fill without saving |
| [`requestAutofill()`](autofill-manager/requestautofill.md) | Asks the service for suggestions for a view right away, the same as when the user asks to fill |

## When a fill ends

When an activity finishes, the system ends the fill on that activity. In an app written with Nacre, the screens in an activity are built from views in JS: after a successful sign-in the app moves on to the next screen, but the activity doesn't finish, so the system doesn't know that the fill is complete.

So after a form is submitted successfully, call [`commit()`](autofill-manager/commit.md); the service then offers to save the account and password just entered. When the user abandons the form (closes the sign-in screen and doesn't sign in), call [`cancel()`](autofill-manager/cancel.md), and the service doesn't offer to save. When the submission fails (for example, the password is wrong), call neither; the user corrects it and submits again.

What the service's offer to save looks like is up to the service.

## After the activity is destroyed

After the activity is destroyed, its `AutofillManager` is still there: `isEnabled`, `hasEnabledAutofillServices`, and `isAutofillSupported` read the values at the moment of destruction; `commit()`, `cancel()`, and `requestAutofill()` throw `InvalidStateError`.

## When the phone doesn't support autofill

When the phone doesn't support autofill (`isAutofillSupported` is `false`), all three values are `false` and the three methods do nothing. They still throw when an argument is wrong or the activity is destroyed.

## Examples

### A sign-in form

Starting from a blank app. The email field and the password field tell the service what each holds; after a successful sign-in, call `commit()`.

```js
application.addEventListener('activitycreate', (e) => {
  const activity = e.activity;
  const form = new LinearLayout(activity);
  form.orientation = 'vertical';

  const account = new EditText(activity);
  account.hint = 'Email';
  account.inputType = InputType.TYPE_CLASS_TEXT | InputType.TYPE_TEXT_VARIATION_EMAIL_ADDRESS;
  account.setSingleLine(true);
  account.autofillHints = ['emailAddress', 'username'];

  const password = new EditText(activity);
  password.hint = 'Password';
  password.inputType = InputType.TYPE_CLASS_TEXT | InputType.TYPE_TEXT_VARIATION_PASSWORD;
  password.autofillHints = ['password'];

  const submit = new TextView(activity);
  submit.text = 'Sign in';
  submit.setTextSize(0, 36);
  submit.addEventListener('click', async () => {
    const response = await fetch('https://example.com/login', {
      method: 'POST',
      body: JSON.stringify({ account: account.text, password: password.text }),
    });
    if (response.ok) {
      activity.autofillManager.commit();
      console.log('Signed in');
    }
  });

  form.addView(account);
  form.addView(password);
  form.addView(submit);
  activity.setContentView(form);
});
```

**Effect**

- When the user taps into the email field, the autofill service offers the saved accounts; picking one fills in both the email field and the password field.
- After the user types them in and signs in successfully, the console prints `Signed in`, and the service offers to save this account and password.

### Let the user ask to fill

While autofill is on, show "Fill from password manager" below the password field; tapping it offers suggestions right away.

```js
application.addEventListener('activitycreate', (e) => {
  const activity = e.activity;
  const page = new LinearLayout(activity);
  page.orientation = 'vertical';

  const password = new EditText(activity);
  password.inputType = InputType.TYPE_CLASS_TEXT | InputType.TYPE_TEXT_VARIATION_PASSWORD;
  password.autofillHints = ['password'];

  const fill = new TextView(activity);
  fill.text = 'Fill from password manager';
  fill.addEventListener('click', () => {
    activity.autofillManager.requestAutofill(password);
  });

  page.addView(password);
  page.addView(fill);
  activity.setContentView(page);

  activity.addEventListener('resume', () => {
    fill.visibility = activity.autofillManager.isEnabled ? 'visible' : 'gone';
  });
});
```

**Effect**

- While autofill is on, "Fill from password manager" is shown; tapping it makes the service offer the saved passwords.
- When the user turns autofill off in the system settings and comes back to the app, this line is hidden.

## Corresponding Android API

| Java | JS |
| --- | --- |
| `activity.getSystemService(AutofillManager.class)` | `activity.autofillManager` |
| `afm.isEnabled()` | `afm.isEnabled` |
| `afm.hasEnabledAutofillServices()` | `afm.hasEnabledAutofillServices` |
| `afm.isAutofillSupported()` | `afm.isAutofillSupported` |
| `afm.commit()` | `afm.commit()` |
| `afm.cancel()` | `afm.cancel()` |
| `afm.requestAutofill(view)` | `afm.requestAutofill(view)` |
| `view.setAutofillHints(View.AUTOFILL_HINT_PASSWORD)` | `view.autofillHints = ['password']` |
| `view.setImportantForAutofill(View.IMPORTANT_FOR_AUTOFILL_NO)` | `view.importantForAutofill = 'no'` |

Java's `AUTOFILL_HINT_*` and `IMPORTANT_FOR_AUTOFILL_*` constants are written as strings here.

## See also

- [`Activity`](activity.md): `autofillManager` hangs off it
- [`autofillHints`](view.md): what a view holds
- [`importantForAutofill`](view.md): whether the service looks at a view
- [`EditText`](edit-text.md): text fields
- [Build a text field](../guides/text-input.md#ime-action-keys)
