---
type: reference
native: "android.location.LocationManager#isProviderEnabled"
---

# `LocationManager`: `isProviderEnabled()` method

The **`isProviderEnabled()`** method returns whether a given location provider is on right now.

## Syntax

```
isProviderEnabled(provider)
```

### Parameters

**`provider`**

The name of a location provider, such as `'gps'`. Converted to a string with `String()`; `null` and `undefined` count as the empty string. It must be a provider this phone has (one in [`getProviders()`](getproviders.md)).

### Return value

A boolean: `true` when the provider is on, `false` when it is off.

- Every call asks the system for the current state.
- When a provider is turned on or off, [`providerschange`](providerschange-event.md) is dispatched.
- It needs no permission; it can be called without a location permission.

### Exceptions

**`TypeError`**

- No argument at all: `Failed to execute 'isProviderEnabled' on 'LocationManager': 1 argument required, but only 0 present.`
- The name is the empty string: `Failed to execute 'isProviderEnabled' on 'LocationManager': the provider name is empty`
- This phone doesn't have the provider (it isn't in [`getProviders()`](getproviders.md)): `Failed to execute 'isProviderEnabled' on 'LocationManager': there is no provider named "nacre-nothing"; this device has: …`, followed by the providers this phone has, separated by ` / `.

## Examples

```js
const manager = application.locationManager;
for (const provider of manager.getProviders()) {
  console.log(provider, manager.isProviderEnabled(provider) ? 'on' : 'off');
}
```

**Result**: The console prints one line for each location provider on this phone, such as `gps on`.

## Corresponding Android API

`LocationManager.isProviderEnabled(String provider)`.

## See also

- [`providerschange`](providerschange-event.md): a provider was turned on or off
- [`getProviders()`](getproviders.md): `{ enabledOnly: true }` gets all the providers that are on at once
- [`isLocationEnabled`](islocationenabled.md): the system's main location setting
