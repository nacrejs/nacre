---
type: reference
native: "android.location.LocationManager#requestLocationUpdates"
---

# `LocationManager`：`requestLocationUpdates()` 方法

**`requestLocationUpdates()`** 方法让一个定位来源开始持续定位。之后每有新的位置，`application.locationManager` 上派发一次 [`locationchange`](locationchange-event.md)，直到调用 [`removeUpdates()`](removeupdates.md)。

## 语法

```
requestLocationUpdates(provider, { interval })
requestLocationUpdates(provider, { interval, minUpdateDistance, quality, minUpdateInterval, maxUpdates, duration, maxUpdateDelay })
```

### 参数

**`provider`**

定位来源的名字，比如 `'gps'`。按 `String()` 转成字符串。必须是这台手机上有的来源（在 [`getProviders()`](getproviders.md) 里）。

**`request.interval`**

必填。希望多久来一次位置，单位毫秒，0 或更大。按 `Number()` 转换后向零取整，给 `null` 时当作 0；只有不给（或者给 `undefined`）才报错。实际的间隔由系统定，可能比它长，也可能比它短。

**`request.minUpdateDistance`**

可选。位置至少移动多远才送来新的位置，单位米，0 或更大，可以有小数。不给是 0：不管移没移动都送。

**`request.quality`**

可选。要多准、多省电，下面的一个名字。不给是 `'balancedPowerAccuracy'`。Android 12 起才能给。

| 名字 | 意思 |
| --- | --- |
| `'highAccuracy'` | 尽量准，可能更耗电 |
| `'balancedPowerAccuracy'` | 在准和省电之间折中 |
| `'lowPower'` | 尽量省电，可能不太准 |

每种取值实际的差别看定位来源。

**`request.minUpdateInterval`**

可选。两次位置之间至少隔多久，单位毫秒，0 或更大。别的 App 让系统定位得更勤时，这个 App 收到位置的间隔也不会短于它。不给或给 `null` 时和 `interval` 一样。Android 12 起才能给。

**`request.maxUpdates`**

可选。收到这么多次位置之后自动停下，至少 1。不给或给 `null` 是不限次数。Android 12 起才能给。

**`request.duration`**

可选。开始之后过这么久自动停下，单位毫秒，至少 1。不给或给 `null` 是一直收。Android 12 起才能给。

**`request.maxUpdateDelay`**

可选。系统可以把位置攒多久再一起送来，单位毫秒，0 或更大。不给是 0：有了就送。大于 `interval` 时，系统可以攒几个位置在一次 `locationchange` 里一起送，[`locations`](../location-change-event/locations.md) 里有几项；这样更省电。Android 12 起才能给。

`minUpdateDistance` 以外的整数成员都按 `Number()` 转换后向零取整。成员的值是 `undefined` 当作没给。

### 返回值

无（`undefined`）。

### 异常

**`TypeError`**

- 参数不到两个：`Failed to execute 'requestLocationUpdates' on 'LocationManager': 2 arguments required, but only 1 present.`
- 名字是空串：`Failed to execute 'requestLocationUpdates' on 'LocationManager': the provider name is empty`
- 这台手机没有这个来源：`Failed to execute 'requestLocationUpdates' on 'LocationManager': there is no provider named "nacre-nothing"; this device has: …`，后面列出这台手机有的来源，用 ` / ` 隔开。
- `request` 不是对象：`Failed to execute 'requestLocationUpdates' on 'LocationManager': request must be an object, got 1000`
- 没给 `interval`（或者给的是 `undefined`）：`Failed to execute 'requestLocationUpdates' on 'LocationManager': request.interval is required`
- 整数成员转出来不是有限数：比如 `Failed to execute 'requestLocationUpdates' on 'LocationManager': interval: expected a finite number, got "abc"`
- `minUpdateDistance` 转出来不是有限数：`Failed to execute 'requestLocationUpdates' on 'LocationManager': minUpdateDistance must be a finite number, got "far"`
- `quality` 不是上面的名字：`Failed to execute 'requestLocationUpdates' on 'LocationManager': quality has no value "best"; expected one of: highAccuracy / balancedPowerAccuracy / lowPower`

**`RangeError`**

成员比允许的最小值小：

- `interval`、`minUpdateDistance`、`minUpdateInterval`、`maxUpdateDelay` 小于 0：比如 `Failed to execute 'requestLocationUpdates' on 'LocationManager': interval must be at least 0, got -1`
- `maxUpdates`、`duration` 小于 1：比如 `Failed to execute 'requestLocationUpdates' on 'LocationManager': maxUpdates must be at least 1, got 0`

**`DOMException`**

- Android 11 上给了 `interval`、`minUpdateDistance` 以外的成员（哪怕给的是默认值），`NotSupportedError`：比如 `Failed to execute 'requestLocationUpdates' on 'LocationManager': quality needs Android 12 or later`
- 没有定位权限，`NotAllowedError`：`requestLocationUpdates: this App does not have the location permission it needs`。错误的 `cause` 是一个 `Error`，`name` 是 `SecurityException`。见[权限](../location-manager.md#权限)。

## 说明

- 对同一个来源再调一次，是换成新的参数，不是再开一份。
- 几个来源可以同时收，各收各的。`locationchange` 的 [`provider`](../location-change-event/provider.md) 说明是哪个来源的位置。
- 位置一直送来，直到调用 [`removeUpdates()`](removeupdates.md)。只在页面看得见时要位置的，在页面的 [`stop`](../activity/stop-event.md) 里停掉，见指南[获取位置](../../guides/location.md#页面看得见时持续收位置)。

## 示例

### 每秒一次

```js
const manager = application.locationManager;
manager.addEventListener('locationchange', (e) => {
  const last = e.locations[e.locations.length - 1];
  console.log(e.provider, last.latitude, last.longitude);
});
manager.requestLocationUpdates(LocationManager.GPS_PROVIDER, { interval: 1000 });
```

**效果**：有了精确位置的权限之后，控制台大约每秒输出一行：`gps`、纬度、经度。

### 走出 50 米才更新，省电

```js
const manager = application.locationManager;
manager.requestLocationUpdates(LocationManager.NETWORK_PROVIDER, {
  interval: 60000,
  minUpdateDistance: 50,
});
```

**效果**：大约每分钟最多一次，而且位置要移动 50 米以上才送来新的位置。

## 对应的 Android API

`LocationManager.requestLocationUpdates(String provider, LocationRequest request, Executor executor, LocationListener listener)`；Android 11 上是 `requestLocationUpdates(String provider, long minTimeMs, float minDistanceM, Executor executor, LocationListener listener)`。

- `LocationRequest` 的设置写成 `request` 对象：`setIntervalMillis()` → `interval`，`setMinUpdateDistanceMeters()` → `minUpdateDistance`，`setQuality()` → `quality`（整数常量写成名字），`setMinUpdateIntervalMillis()` → `minUpdateInterval`，`setMaxUpdates()` → `maxUpdates`，`setDurationMillis()` → `duration`，`setMaxUpdateDelayMillis()` → `maxUpdateDelay`。
- `LocationListener` 的 `onLocationChanged()` 改成 `application.locationManager` 上的 [`locationchange`](locationchange-event.md) 事件。
- 每个来源一份请求：Java 用同一个 listener 再请求一次是换参数，这里按来源名。
- Java 没有权限时抛 `SecurityException`，这里是 `NotAllowedError`。

## 参见

- [`locationchange`](locationchange-event.md)：位置送来时
- [`removeUpdates()`](removeupdates.md)：停下
- [获取位置](../../guides/location.md)
