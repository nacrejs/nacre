---
type: reference
native: "android.view.autofill.AutofillManager#isEnabled"
---

# `AutofillManager`: `isEnabled` property

The read-only **`isEnabled`** property says whether autofill is on for this app: the user has picked an autofill service in the system settings, and the service hasn't excluded this app.

## Value

A boolean.

- Readable: yes. While the activity is there, every read asks the system for the current state.
- Writable: no. Assigning to it throws `TypeError`.
- `true`: on. When the user taps into a text field the service looks at, the system starts a fill; [`requestAutofill()`](requestautofill.md) can ask the service for suggestions.
- `false`: off: the user hasn't picked a service, or the service has excluded this app, or the phone doesn't support autofill. [`commit()`](commit.md), [`cancel()`](cancel.md), and [`requestAutofill()`](requestautofill.md) don't throw and have no effect.
- There is no change event: Android doesn't announce that it changed. The user may change it in the system settings; when they come back to the app the activity dispatches [`resume`](../activity.md), so read it again there.
- After the activity is destroyed it reads the value at the moment of destruction.
- Use it to decide whether to show the user a button such as "Fill from password manager".
- On a Pixel 6 (Android 17) it reads `true`.

## Examples

```js
application.addEventListener('activitycreate', (e) => {
  const activity = e.activity;
  activity.addEventListener('resume', () => {
    console.log('Autofill on', activity.autofillManager.isEnabled);
  });
});
```

**Effect**: Every time the activity comes to the foreground, the console prints `Autofill on true` or `Autofill on false`.

## Corresponding Android API

`AutofillManager.isEnabled()`.

## See also

- [`isAutofillSupported`](isautofillsupported.md): whether the phone supports it
- [`requestAutofill()`](requestautofill.md): ask the service for suggestions
- [`resume`](../activity.md): read it again when coming back to the foreground
