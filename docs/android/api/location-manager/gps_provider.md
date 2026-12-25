---
type: reference
native: "android.location.LocationManager#GPS_PROVIDER"
---

# `LocationManager.GPS_PROVIDER` 静态属性

**`LocationManager.GPS_PROVIDER`** 静态属性是卫星定位这个定位来源的名字：`'gps'`。这个来源用 GPS、北斗这类卫星导航系统定位。

## 值

字符串 `'gps'`。

- 可读：是。
- 可写：否。给它赋值抛 `TypeError`。
- 不会变，没有变化通知。
- 要用户给了 `android.permission.ACCESS_FINE_LOCATION`。只有 `ACCESS_COARSE_LOCATION` 时，从这个来源取位置得到 `NotAllowedError`。
- 在室外准，在室内可能定不到。

## 示例

```js
const manager = application.locationManager;
console.log(LocationManager.GPS_PROVIDER, manager.isProviderEnabled(LocationManager.GPS_PROVIDER));
```

**结果**：控制台输出 `gps`，后面是这个来源现在开没开，比如 `gps true`。

## 对应的 Android API

`LocationManager.GPS_PROVIDER`。

## 参见

- [`LocationManager`](../location-manager.md#定位来源)：几种定位来源
- [`getCurrentLocation()`](getcurrentlocation.md)：从一个来源要一次位置
