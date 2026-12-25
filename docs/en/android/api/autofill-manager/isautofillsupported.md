---
type: reference
native: "android.view.autofill.AutofillManager#isAutofillSupported"
---

# `AutofillManager`: `isAutofillSupported` property

The read-only **`isAutofillSupported`** property says whether this phone supports autofill.

## Value

A boolean.

- Readable: yes. While the activity is there, every read asks the system for the current state.
- Writable: no. Assigning to it throws `TypeError`.
- `true`: supported. The user can pick an autofill service in the system settings. Supported doesn't mean on: the user may not have picked a service; whether it is on is [`isEnabled`](isenabled.md).
- `false`: not supported, for example on some low-end phones, or when the device's management policy forbids autofill. Then [`isEnabled`](isenabled.md) and [`hasEnabledAutofillServices`](hasenabledautofillservices.md) are also `false`, and [`commit()`](commit.md), [`cancel()`](cancel.md), and [`requestAutofill()`](requestautofill.md) do nothing.
- There is no change event: Android doesn't announce that it changed. When the user comes back to the app the activity dispatches [`resume`](../activity/resume-event.md), so read it again there.
- After the activity is destroyed it reads the value at the moment of destruction.
- On a Pixel 6 (Android 17) it reads a boolean.

## Examples

```js
application.addEventListener('activitycreate', (e) => {
  console.log('Autofill supported', e.activity.autofillManager.isAutofillSupported);
});
```

**Effect**: When the activity is created, the console prints `Autofill supported true` or `Autofill supported false`.

## Corresponding Android API

`AutofillManager.isAutofillSupported()`.

## See also

- [`isEnabled`](isenabled.md): whether autofill is on for this app
