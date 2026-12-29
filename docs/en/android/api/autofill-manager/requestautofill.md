---
type: reference
native: "android.view.autofill.AutofillManager#requestAutofill"
---

# `AutofillManager`: `requestAutofill()` method

The **`requestAutofill()`** method asks the autofill service for suggestions for a view right away, the same as when the user asks to fill.

## Syntax

```
requestAutofill(view)
```

### Parameters

**`view`**

The view to fill, usually a text field. It must be on this activity: `view.activity` is the activity this `AutofillManager` belongs to.

### Return value

None (`undefined`).

### Exceptions

**`TypeError`**

- No argument: `Failed to execute 'requestAutofill' on 'AutofillManager': 1 argument required, but only 0 present.`
- `view` isn't a view: `Failed to execute 'requestAutofill' on 'AutofillManager': parameter 1 is not of type 'View'.`

**`DOMException`**

- The activity is destroyed, `InvalidStateError`: `Failed to execute 'requestAutofill' on 'AutofillManager': the activity has been destroyed`
- `view` is free, or on another activity, `InvalidStateError`: `Failed to execute 'requestAutofill' on 'AutofillManager': the view is not attached to this activity`

The argument is checked first: when `view` isn't a view, the `TypeError` above is thrown.

## Description

- When the user taps into a text field the service looks at, the system starts a fill by itself, so usually there is no need to call it. It is for places where the user explicitly asks to fill: a "Fill from password manager" button next to a text field, or an "Autofill" item in a menu.
- After it is called, the system starts a new fill and the service offers suggestions.
- Calling it while autofill is off ([`isEnabled`](isenabled.md) is `false`) doesn't throw and has no effect. Read `isEnabled` first, and show such a button only while it is on.

## Examples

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
    if (activity.autofillManager.isEnabled) activity.autofillManager.requestAutofill(password);
  });

  page.addView(password);
  page.addView(fill);
  activity.setContentView(page);
});
```

**Effect**: While autofill is on, tapping "Fill from password manager" makes the service offer the saved passwords.

```js
application.addEventListener('activitycreate', (e) => {
  const field = new EditText(e.activity);
  try {
    e.activity.autofillManager.requestAutofill(field);
  } catch (err) {
    console.log(err instanceof DOMException ? err.name : err);
  }
});
```

**Result**: The console prints `InvalidStateError`: `field` hasn't been put in the activity yet.

## Corresponding Android API

`AutofillManager.requestAutofill(View)`. Java accepts any view; here the view must be on this activity, or `InvalidStateError` is thrown.

## See also

- [`isEnabled`](isenabled.md): whether autofill is on
- [`autofillHints`](../view.md): tell the service what this view holds
