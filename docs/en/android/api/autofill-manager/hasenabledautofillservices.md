---
type: reference
native: "android.view.autofill.AutofillManager#hasEnabledAutofillServices"
---

# `AutofillManager`: `hasEnabledAutofillServices` property

The read-only **`hasEnabledAutofillServices`** property says whether this app itself is the autofill service the user picked in the system settings.

## Value

A boolean.

- Readable: yes. While the activity is there, every read asks the system for the current state.
- Writable: no. Assigning to it throws `TypeError`.
- `true`: this app itself comes with an autofill service (brought in by a [native module](../native-modules.md), for example), and it is the one the user picked.
- `false`: the service the user picked isn't this app's, or no service is picked.
- It doesn't answer "has the user picked an autofill service": while another app's service is on, it is also `false`. To know whether autofill is on for this app, look at [`isEnabled`](isenabled.md).
- There is no change event: Android doesn't announce that it changed. When the user comes back to the app the activity dispatches [`resume`](../activity/resume-event.md), so read it again there.
- After the activity is destroyed it reads the value at the moment of destruction.
- On a Pixel 6 (Android 17) it reads a boolean.

## Examples

```js
application.addEventListener('activitycreate', (e) => {
  const manager = e.activity.autofillManager;
  console.log(manager.hasEnabledAutofillServices, manager.isEnabled);
});
```

**Result**: When the user has picked another app's autofill service, the console prints `false true`.

## Corresponding Android API

`AutofillManager.hasEnabledAutofillServices()`.

## See also

- [`isEnabled`](isenabled.md): whether autofill is on for this app
