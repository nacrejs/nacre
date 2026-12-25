---
type: reference
native: android.location.LocationManager
status: partial
---

# `LocationManager`

**`LocationManager`** 表示系统的定位服务：从手机的定位来源取位置，在 App 要的时候持续送来新的位置，还管着系统的「位置信息」开关。整个 App 只有一个，从 [`application.locationManager`](application/locationmanager.md) 拿到。

取到的位置是一个 [`ALocation`](a-location.md)：经纬度、精度、海拔、速度、方向，以及定位的时刻。

**定位来源**（provider）是手机上算出位置的一种方式，用一个名字表示，比如 `'gps'`。取位置的方法都要指定从哪个来源取，见下面的[定位来源](#定位来源)。

取位置要用户同意定位权限，见下面的[权限](#权限)。

**继承关系**：`EventTarget` → `LocationManager`

怎么申请权限、取一次位置、在页面看得见时持续收位置，见指南[获取位置](../guides/location.md)。

## 构造函数

不能用 `new` 创建。`new LocationManager()` 抛 `TypeError`，信息是 `Illegal constructor: LocationManager is created by the system, not by new`。用 [`application.locationManager`](application/locationmanager.md)，每次读到的是同一个对象。

## 静态属性

定位来源的名字，全部只读：

| 属性 | 说明 |
| --- | --- |
| [`LocationManager.GPS_PROVIDER`](location-manager/gps_provider.md) <small>只读</small> | `'gps'`：卫星定位 |
| [`LocationManager.NETWORK_PROVIDER`](location-manager/network_provider.md) <small>只读</small> | `'network'`：按附近的基站和 Wi-Fi 定位 |
| [`LocationManager.PASSIVE_PROVIDER`](location-manager/passive_provider.md) <small>只读</small> | `'passive'`：自己不定位，收别的 App 要来的位置 |
| [`LocationManager.FUSED_PROVIDER`](location-manager/fused_provider.md) <small>只读</small> | `'fused'`：综合几种方式定位。Android 12 起 |

## 实例属性

| 属性 | 说明 |
| --- | --- |
| [`isLocationEnabled`](location-manager/islocationenabled.md) <small>只读</small> | 系统的「位置信息」开关开没开 |

## 实例方法

定位来源：

| 方法 | 说明 |
| --- | --- |
| [`getProviders()`](location-manager/getproviders.md) | 这台手机上的定位来源的名字 |
| [`hasProvider()`](location-manager/hasprovider.md) | 这台手机上有没有某个定位来源。Android 12 起 |
| [`isProviderEnabled()`](location-manager/isproviderenabled.md) | 某个定位来源现在开没开 |

位置：

| 方法 | 说明 |
| --- | --- |
| [`getLastKnownLocation()`](location-manager/getlastknownlocation.md) | 某个来源上一次的位置，可能是很久以前的 |
| [`getCurrentLocation()`](location-manager/getcurrentlocation.md) | 要一次新的位置，返回 `Promise` |
| [`requestLocationUpdates()`](location-manager/requestlocationupdates.md) | 开始持续收某个来源的位置 |
| [`removeUpdates()`](location-manager/removeupdates.md) | 停止收某个来源的位置 |

## 事件

| 事件 | 什么时候派发 |
| --- | --- |
| [`locationchange`](location-manager/locationchange-event.md) | 用 `requestLocationUpdates()` 要了位置的来源有了新的位置 |
| [`locationenabledchange`](location-manager/locationenabledchange-event.md) | 系统的「位置信息」开关打开或关掉 |
| [`providerschange`](location-manager/providerschange-event.md) | 定位来源打开或关掉 |

## 定位来源

| 名字 | 怎么定位 |
| --- | --- |
| `'gps'` | 用卫星定位（GPS、北斗这类卫星导航系统）。在室外准，在室内可能定不到 |
| `'network'` | 按附近的手机基站和 Wi-Fi 定位。不如 `'gps'` 准 |
| `'fused'` | 系统综合卫星、基站、Wi-Fi 和手机上的传感器给出位置。Android 12 起才有这个名字，手机上有没有这个来源看机型 |
| `'passive'` | 自己不定位。别的 App 让系统定位时，这个 App 也收到那些位置 |

一台手机上有哪些来源，用 [`getProviders()`](location-manager/getproviders.md) 或 [`hasProvider()`](location-manager/hasprovider.md) 查。把这台手机没有的名字传给取位置的方法，抛 `TypeError`，报错里列出这台手机有的来源。

## 权限

取位置要用户同意下面两个运行时权限中的一个。先在 `nacre.config.json` 的 `permissions` 里声明（见[配置 App](../guides/project-config.md#声明权限)），再用 [`activity.requestPermissions()`](activity/requestpermissions.md) 向用户申请：

| 权限 | 能拿到什么 |
| --- | --- |
| `android.permission.ACCESS_FINE_LOCATION` | 精确的位置 |
| `android.permission.ACCESS_COARSE_LOCATION` | 大致的位置 |

- 两个权限都没有时，[`getLastKnownLocation()`](location-manager/getlastknownlocation.md) 和 [`requestLocationUpdates()`](location-manager/requestlocationupdates.md) 抛 `NotAllowedError`（一个 [`DOMException`](dom-exception.md)），[`getCurrentLocation()`](location-manager/getcurrentlocation.md) 返回的 `Promise` 以它拒绝。
- 只有 `ACCESS_COARSE_LOCATION` 时，`'gps'` 用不了，同样是 `NotAllowedError`。
- 查定位来源、读 `isLocationEnabled` 不要权限。

## 示例

### 取一次位置

从空白 App 开始。先在 `nacre.config.json` 里声明两个定位权限：

```json
{
  "permissions": [
    "android.permission.ACCESS_COARSE_LOCATION",
    "android.permission.ACCESS_FINE_LOCATION"
  ]
}
```

然后在 `main.js` 里，页面建好时申请权限，再要一次卫星定位的位置：

```js
const FINE = 'android.permission.ACCESS_FINE_LOCATION';
const COARSE = 'android.permission.ACCESS_COARSE_LOCATION';
const manager = application.locationManager;

application.addEventListener('activitycreate', async (e) => {
  const result = await e.activity.requestPermissions([COARSE, FINE]);
  if (result[FINE] !== 'granted') {
    console.log('没有精确位置的权限');
    return;
  }
  const location = await manager.getCurrentLocation(LocationManager.GPS_PROVIDER);
  if (location === null) {
    console.log('没有定到位');
    return;
  }
  console.log('纬度', location.latitude, '经度', location.longitude, '精度', location.accuracy, '米');
});
```

**效果**

- 页面建好时，系统弹出对话框，问是否允许 App 获取位置。
- 用户同意后，控制台输出一行：现在的纬度、经度（度）和水平精度（米）。
- 用户不同意时，输出 `没有精确位置的权限`。

## 对应的 Android API

| Java | JS |
| --- | --- |
| `context.getSystemService(LocationManager.class)` | `application.locationManager` |
| `lm.isLocationEnabled()` | `lm.isLocationEnabled` |
| `lm.getAllProviders()` | `lm.getProviders()` |
| `lm.getProviders(true)` | `lm.getProviders({ enabledOnly: true })`，不按 App 有没有权限去掉来源，见 [`getProviders()`](location-manager/getproviders.md) |
| `lm.hasProvider(provider)` | `lm.hasProvider(provider)` |
| `lm.isProviderEnabled(provider)` | `lm.isProviderEnabled(provider)` |
| `lm.getLastKnownLocation(provider)` | `lm.getLastKnownLocation(provider)` |
| `lm.getCurrentLocation(provider, request, cancellationSignal, executor, consumer)` | `await lm.getCurrentLocation(provider, { signal, quality, duration })` |
| `lm.requestLocationUpdates(provider, request, executor, listener)` | `lm.requestLocationUpdates(provider, { interval, … })`，位置从 `locationchange` 事件来 |
| `lm.removeUpdates(listener)` | `lm.removeUpdates(provider)` |
| 接收 `LocationManager.MODE_CHANGED_ACTION` 广播 | `lm.addEventListener('locationenabledchange', …)` |
| 接收 `LocationManager.PROVIDERS_CHANGED_ACTION` 广播 | `lm.addEventListener('providerschange', …)` |

## 参见

- [获取位置](../guides/location.md)：申请权限、取一次位置、持续收位置
- [`ALocation`](a-location.md)：取到的位置
- [`LocationChangeEvent`](location-change-event.md)：`locationchange` 的事件对象
- [申请运行时权限](../guides/permissions.md)
- [`Application`](application.md)：`locationManager` 挂在它上面
