---
type: reference
native: "android.view.autofill.AutofillManager#commit"
---

# `AutofillManager`: `commit()` method

The **`commit()`** method ends this fill on the activity as completed: the autofill service may now offer to save what the user newly entered or changed in the form.

## Syntax

```
commit()
```

### Parameters

None.

### Return value

None (`undefined`).

### Exceptions

**`DOMException`**

Called after the activity is destroyed, it throws `InvalidStateError`: `Failed to execute 'commit' on 'AutofillManager': the activity has been destroyed`.

## Description

- Call it after a form is submitted successfully: signing in, signing up, changing a password, finishing a shipping address. The screens in an activity are built from views in JS; after the submission the activity doesn't finish, so the system doesn't know the fill is complete, and the app has to tell it.
- Don't call it when the submission fails (for example, the password is wrong); otherwise the service offers to save a wrong password. Let the user correct it and submit again, and call it after that succeeds.
- After it is called, the service offers the user to save. What the offer looks like is up to the service.
- Calling it before a fill has started (the user hasn't tapped into any text field the service looks at) doesn't throw.
- Calling it while autofill is off ([`isEnabled`](isenabled.md) is `false`) doesn't throw and has no effect.
- After it is called, when the user taps into a text field again, the system starts a new fill.

## Examples

```js
application.addEventListener('activitycreate', (e) => {
  const activity = e.activity;
  const form = new LinearLayout(activity);
  form.orientation = 'vertical';

  const account = new EditText(activity);
  account.autofillHints = ['username'];
  const password = new EditText(activity);
  password.inputType = InputType.TYPE_CLASS_TEXT | InputType.TYPE_TEXT_VARIATION_PASSWORD;
  password.autofillHints = ['password'];
  password.imeOptions = EditorInfo.IME_ACTION_DONE;

  password.addEventListener('editoraction', async () => {
    const response = await fetch('https://example.com/login', {
      method: 'POST',
      body: JSON.stringify({ account: account.text, password: password.text }),
    });
    if (response.ok) activity.autofillManager.commit();
  });

  form.addView(account);
  form.addView(password);
  activity.setContentView(form);
});
```

**Effect**: The user fills in the account and password and presses "Done" on the keyboard; after a successful sign-in, the service offers to save this account and password; after a failed one, it doesn't.

## Corresponding Android API

`AutofillManager.commit()`. In Java the system ends the fill by itself when the activity finishes, so there is no need to call it; here the activity usually doesn't finish after signing in, so call it.

## See also

- [`cancel()`](cancel.md): end this fill without saving
- [`autofillHints`](../view.md): tell the service what each text field holds
- [`AutofillManager`](../autofill-manager.md#when-a-fill-ends): when a fill ends
