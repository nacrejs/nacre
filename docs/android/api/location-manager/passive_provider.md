---
type: reference
native: "android.location.LocationManager#PASSIVE_PROVIDER"
---

# `LocationManager.PASSIVE_PROVIDER` 静态属性

**`LocationManager.PASSIVE_PROVIDER`** 静态属性是一个特殊的定位来源的名字：`'passive'`。它自己不定位，别的 App 让系统定位时，这个 App 也收到那些位置。

## 值

字符串 `'passive'`。

- 可读：是。
- 可写：否。给它赋值抛 `TypeError`。
- 不会变，没有变化通知。
- 没有定位权限时，[`getProviders()`](getproviders.md) 里也有它。
- 用它持续收位置不额外耗电，但没有别的 App 在定位时什么都收不到。收到的位置的 [`provider`](../a-location/provider.md) 是真正定位的那个来源。

## 示例

```js
const manager = application.locationManager;
manager.addEventListener('locationchange', (e) => {
  if (e.provider !== LocationManager.PASSIVE_PROVIDER) return;
  for (const location of e.locations) {
    console.log('顺带收到', location.provider, location.latitude, location.longitude);
  }
});
manager.requestLocationUpdates(LocationManager.PASSIVE_PROVIDER, { interval: 60000 });
```

**效果**：有了定位权限之后，别的 App 定位时，控制台输出那些位置的来源和经纬度。

## 对应的 Android API

`LocationManager.PASSIVE_PROVIDER`。

## 参见

- [`LocationManager`](../location-manager.md#定位来源)：几种定位来源
- [`requestLocationUpdates()`](requestlocationupdates.md)
