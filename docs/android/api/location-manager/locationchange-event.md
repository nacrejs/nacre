---
type: reference
native: "android.location.LocationListener#onLocationChanged"
---

# `LocationManager`：`locationchange` 事件

**`locationchange`** 事件在用 [`requestLocationUpdates()`](requestlocationupdates.md) 要了位置的定位来源有了新的位置时派发。

## 语法

```
application.locationManager.addEventListener('locationchange', (event) => { })
```

## 事件对象

[`LocationChangeEvent`](../location-change-event.md)。`target` 是 `application.locationManager`，不能取消。带两个字段：

- [`provider`](../location-change-event/provider.md)：哪个定位来源的位置，比如 `'gps'`。
- [`locations`](../location-change-event/locations.md)：新的位置，[`ALocation`](../a-location.md) 的冻结数组，旧的在前。一般只有一项；系统把几个位置攒起来一起送时有几项。

## 什么时候派发

- 只为调过 `requestLocationUpdates()`、还没调 [`removeUpdates()`](removeupdates.md) 的来源派发。只加监听器、不调 `requestLocationUpdates()`，收不到。
- 多久派发一次，看 `requestLocationUpdates()` 的 `interval`、`minUpdateDistance` 这些参数，由系统定。
- 在稍后派发，不在系统送来位置的那一刻。
- 同时收几个来源时，每个来源的位置分开派发，用 `provider` 区分。

## 示例

```js
const manager = application.locationManager;
manager.addEventListener('locationchange', (e) => {
  for (const location of e.locations) {
    console.log(e.provider, location.latitude.toFixed(5), location.longitude.toFixed(5));
  }
});
manager.requestLocationUpdates(LocationManager.GPS_PROVIDER, { interval: 1000 });
```

**效果**：有了精确位置的权限之后，每送来一个位置，控制台输出一行：`gps`、保留 5 位小数的纬度和经度。

## 对应的 Android API

`LocationListener.onLocationChanged(Location location)`，以及 Android 12 起一次送几个位置的 `onLocationChanged(List<Location> locations)`。两个都改成这个事件：只有一个位置时 `locations` 只有一项。Java 每次请求传一个 listener，这里所有来源的位置都派发在 `application.locationManager` 上，用 `provider` 区分。

## 参见

- [`LocationChangeEvent`](../location-change-event.md)
- [`requestLocationUpdates()`](requestlocationupdates.md)
- [`removeUpdates()`](removeupdates.md)
