---
type: reference
native: android.content.SharedPreferences.OnSharedPreferenceChangeListener
---

# `SharedPreferencesChangeEvent`

**`SharedPreferencesChangeEvent`** says that a value in local storage changed: which key was written or deleted, or that the whole storage was cleared.

The [`change`](shared-preferences/change-event.md) event of [`application.storage`](application.md) is one.

**Inheritance**: [`Event`](event.md) → `SharedPreferencesChangeEvent`

## Constructor

[`SharedPreferencesChangeEvent()`](shared-preferences-change-event/constructor.md)

Creates a `SharedPreferencesChangeEvent`. The runtime creates it itself when the storage dispatches an event; app code can use it to build an event object and dispatch it with [`dispatchEvent()`](event-target/dispatchevent.md) to try out a listener.

## Instance properties

It also inherits the properties of [`Event`](event.md); the most commonly used are `type` and `target`.

| Property | Description |
| --- | --- |
| [`key`](shared-preferences-change-event/key.md) <small>read-only</small> | The key that changed; `null` when everything was cleared |

This property is on the prototype, not on the event object itself: `Object.keys(event)` and `{ ...event }` do not get it, so read `event.key` directly. See [Events with fields](event.md#events-with-fields).

## Which events are this class

| Object | Event |
| --- | --- |
| [`SharedPreferences`](shared-preferences.md) | [`change`](shared-preferences/change-event.md) |

It cannot be canceled: `cancelable` is `false` and `preventDefault()` has no effect.

## Examples

```js
application.storage.addEventListener('change', (e) => {
  if (e.key === null) {
    console.log('Storage cleared');
  } else {
    console.log(e.key, 'is now', application.storage.get(e.key));
  }
});
application.storage.set('fontSize', 18);
```

**Result**: when `fontSize` was not `18` before, the console prints `fontSize is now 18`.

## Corresponding Android API

The `key` parameter of `SharedPreferences.OnSharedPreferenceChangeListener.onSharedPreferenceChanged(prefs, key)`. The system gives it as a callback parameter; here it is on the event object.

## See also

- [`SharedPreferences`](shared-preferences.md): the object that dispatches it
- [`change`](shared-preferences/change-event.md): when it is dispatched
