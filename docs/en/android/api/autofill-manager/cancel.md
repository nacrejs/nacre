---
type: reference
native: "android.view.autofill.AutofillManager#cancel"
---

# `AutofillManager`: `cancel()` method

The **`cancel()`** method ends this fill on the activity without saving: the autofill service no longer offers to save what was entered this time.

## Syntax

```
cancel()
```

### Parameters

None.

### Return value

None (`undefined`).

### Exceptions

**`DOMException`**

Called after the activity is destroyed, it throws `InvalidStateError`: `Failed to execute 'cancel' on 'AutofillManager': the activity has been destroyed`.

## Description

- Call it when the user abandons a form: closes the sign-in screen and doesn't sign in, or goes back from the form to the previous screen. The screens in an activity are built from views in JS; when going back the activity doesn't finish, so the system doesn't know the form is no longer in use.
- After it is called, the service doesn't offer to save what was entered this time.
- Calling it before a fill has started doesn't throw.
- Calling it while autofill is off ([`isEnabled`](isenabled.md) is `false`) doesn't throw and has no effect.
- When the form is submitted successfully, call [`commit()`](commit.md), not this.

## Examples

```js
application.addEventListener('activitycreate', (e) => {
  const activity = e.activity;
  const form = new LinearLayout(activity);
  form.orientation = 'vertical';

  const password = new EditText(activity);
  password.inputType = InputType.TYPE_CLASS_TEXT | InputType.TYPE_TEXT_VARIATION_PASSWORD;
  password.autofillHints = ['password'];

  const close = new TextView(activity);
  close.text = 'Not now';
  close.addEventListener('click', () => {
    activity.autofillManager.cancel();
    activity.setContentView(new View(activity));
  });

  form.addView(password);
  form.addView(close);
  activity.setContentView(form);
});
```

**Effect**: After the user types something into the password field and taps "Not now", the form is taken off the activity, and the service doesn't offer to save this password.

## Corresponding Android API

`AutofillManager.cancel()`.

## See also

- [`commit()`](commit.md): end this fill as completed
- [`AutofillManager`](../autofill-manager.md#when-a-fill-ends): when a fill ends
