---
type: reference
native: "android.location.LocationManager#getProviders"
---

# `LocationManager`: `getProviders()` method

The **`getProviders()`** method returns the names of the location providers on this phone.

## Syntax

```
getProviders()
getProviders({ enabledOnly })
```

### Parameters

**`options.enabledOnly`**

Optional. A boolean, converted with `Boolean()`; defaults to `false`.

- `false`: returns every location provider on this phone, on or off.
- `true`: returns only the ones that are on right now.

The whole options object can be left out; `null` or `undefined` counts as left out.

### Return value

A frozen array of strings, each the name of a location provider, such as `'gps'`. Every call returns a new array.

- The result is the same whether or not the app has a location permission: it lists which providers the system has and whether they are on, not which ones the app may use. Whether the app may use them depends on the permission; check with [`application.checkSelfPermission()`](../application.md).
- The result with `enabledOnly: true` is part of the result without arguments: the ones for which [`isProviderEnabled()`](isproviderenabled.md) is `true`.
- The methods that get positions accept only names in this list; any other name throws `TypeError`.
- On a Pixel 6 (Android 17), the result includes `'passive'` even without a location permission. The other names and their order depend on the phone.

### Exceptions

**`TypeError`**

options is not an object: `Failed to execute 'getProviders' on 'LocationManager': options must be an object, got 5` (what follows `got` is the value passed in).

## Examples

```js
const manager = application.locationManager;
console.log('All:', manager.getProviders().join(', '));
console.log('On:', manager.getProviders({ enabledOnly: true }).join(', '));
```

**Result**: The console prints two lines: all the location providers on this phone, and those of them that are on right now. On a Pixel 6 (Android 17), the first line includes `passive`.

## Corresponding Android API

`LocationManager.getAllProviders()` and `getProviders(boolean enabledOnly)`, with differences:

- Without arguments (or with `enabledOnly: false`) it is Java's `getAllProviders()`: every provider the system has.
- Java's `getProviders(enabledOnly)` leaves out the providers the app has no permission to use, and gives an empty list when no location permission has been granted. Here nothing is left out by permission: `enabledOnly: true` is the providers among all of them for which `isProviderEnabled()` is `true`.
- The parameter became an options object. Java returns a `List<String>`; here it is a frozen array.

## See also

- [`hasProvider()`](hasprovider.md): whether there is a given provider
- [`isProviderEnabled()`](isproviderenabled.md): whether a given provider is on
- [`LocationManager`](../location-manager.md#providers): the location providers
