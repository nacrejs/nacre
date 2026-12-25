---
type: reference
native: "android.location.LocationManager#GPS_PROVIDER"
---

# `LocationManager.GPS_PROVIDER` static property

The **`LocationManager.GPS_PROVIDER`** static property is the name of the satellite positioning provider: `'gps'`. This provider fixes positions with satellite navigation systems such as GPS and BeiDou.

## Value

The string `'gps'`.

- Readable: yes.
- Writable: no. Assigning to it throws `TypeError`.
- It doesn't change, and there is no change notification.
- It needs the user to have granted `android.permission.ACCESS_FINE_LOCATION`. With only `ACCESS_COARSE_LOCATION`, getting positions from this provider gives `NotAllowedError`.
- Accurate outdoors; may get no fix indoors.

## Examples

```js
const manager = application.locationManager;
console.log(LocationManager.GPS_PROVIDER, manager.isProviderEnabled(LocationManager.GPS_PROVIDER));
```

**Result**: The console prints `gps` followed by whether this provider is on right now, such as `gps true`.

## Corresponding Android API

`LocationManager.GPS_PROVIDER`.

## See also

- [`LocationManager`](../location-manager.md#providers): the location providers
- [`getCurrentLocation()`](getcurrentlocation.md): asking a provider for one position
