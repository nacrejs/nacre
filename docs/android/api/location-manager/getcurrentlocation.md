---
type: reference
native: "android.location.LocationManager#getCurrentLocation"
---

# `LocationManager`：`getCurrentLocation()` 方法

**`getCurrentLocation()`** 方法让一个定位来源定一次位，返回一个 `Promise`，定到之后兑现成这个位置。

## 语法

```
getCurrentLocation(provider)
getCurrentLocation(provider, { signal, quality, duration })
```

### 参数

**`provider`**

定位来源的名字，比如 `'gps'`。按 `String()` 转成字符串。必须是这台手机上有的来源（在 [`getProviders()`](getproviders.md) 里）。

**`options.signal`**

可选。一个 [`AbortSignal`](../abort-signal.md)。它中止时，系统停止这次定位，`Promise` 以 `signal.reason` 拒绝。调用时已经中止的，`Promise` 直接以 `signal.reason` 拒绝，不定位。

**`options.quality`**

可选。要多准、多省电，下面的一个名字：

| 名字 | 意思 |
| --- | --- |
| `'highAccuracy'` | 尽量准，可能更耗电 |
| `'balancedPowerAccuracy'` | 在准和省电之间折中。不给时是这个 |
| `'lowPower'` | 尽量省电，可能不太准 |

每种取值实际的差别看定位来源。Android 12 起才能给。

**`options.duration`**

可选。最多等多久，单位毫秒，至少 1。按 `Number()` 转换后向零取整。到时间还没定到位，`Promise` 兑现成 `null`。Android 12 起才能给。

整个 options 可以不传，传 `null` 或 `undefined` 当作没传。成员的值是 `undefined` 当作没给。

### 返回值

`Promise<ALocation | null>`。

- 定到位时兑现成一个 [`ALocation`](../a-location.md)。
- 等不到位置时兑现成 `null`，不算出错。
- 系统手上有足够新的位置时，可能直接给它，不重新定位。

下面两种情况拒绝：

- 没有定位权限：`DOMException`，`name` 是 `NotAllowedError`，`message` 是 `getCurrentLocation: this App does not have the location permission it needs`。错误的 `cause` 是一个 `Error`，`name` 是 `SecurityException`。
- `options.signal` 中止了：`signal.reason`。`AbortController` 的 `abort()` 不带参数时，它是一个 `name` 为 `AbortError` 的 `DOMException`。

### 异常

下面这些在调用时当场抛出，不定位，也不返回 `Promise`。

**`TypeError`**

- 一个参数都没传：`Failed to execute 'getCurrentLocation' on 'LocationManager': 1 argument required, but only 0 present.`
- 名字是空串：`Failed to execute 'getCurrentLocation' on 'LocationManager': the provider name is empty`
- 这台手机没有这个来源：`Failed to execute 'getCurrentLocation' on 'LocationManager': there is no provider named "nacre-nothing"; this device has: …`，后面列出这台手机有的来源，用 ` / ` 隔开。
- options 不是对象：`Failed to execute 'getCurrentLocation' on 'LocationManager': options must be an object, got 5`
- `signal` 不是 `AbortSignal`：`Failed to execute 'getCurrentLocation' on 'LocationManager': options.signal must be an AbortSignal, got Object`
- `quality` 不是上面的名字：`Failed to execute 'getCurrentLocation' on 'LocationManager': quality has no value "best"; expected one of: highAccuracy / balancedPowerAccuracy / lowPower`
- `duration` 转出来不是有限数：`Failed to execute 'getCurrentLocation' on 'LocationManager': duration: expected a finite number, got "abc"`

**`RangeError`**

- `duration` 小于 1：`Failed to execute 'getCurrentLocation' on 'LocationManager': duration must be at least 1, got 0`

**`DOMException`**

- Android 11 上给了 `quality` 或 `duration`，`NotSupportedError`：`Failed to execute 'getCurrentLocation' on 'LocationManager': quality needs Android 12 or later`

## 示例

### 定一次位

```js
const manager = application.locationManager;
manager.getCurrentLocation(LocationManager.GPS_PROVIDER).then((location) => {
  if (location === null) {
    console.log('没有定到位');
    return;
  }
  console.log(location.latitude, location.longitude, location.accuracy);
});
```

**效果**：有了精确位置的权限之后，定到位时控制台输出纬度、经度（度）和水平精度（米）。

### 最多等 10 秒

```js
const manager = application.locationManager;
const controller = new AbortController();
const timer = setTimeout(() => controller.abort(), 10000);
manager.getCurrentLocation(LocationManager.GPS_PROVIDER, { signal: controller.signal }).then(
  (location) => {
    clearTimeout(timer);
    console.log(location === null ? '没有定到位' : '定到了');
  },
  (err) => {
    clearTimeout(timer);
    if (err instanceof DOMException && err.name === 'AbortError') console.log('10 秒还没定到，不等了');
    else if (err instanceof DOMException && err.name === 'NotAllowedError') console.log('没有定位权限');
    else console.log('出错了', err);
  },
);
```

**效果**：10 秒内定到位时输出 `定到了`；10 秒还没定到时停止定位，输出 `10 秒还没定到，不等了`；没有权限时输出 `没有定位权限`。

## 对应的 Android API

`LocationManager.getCurrentLocation(String provider, LocationRequest request, CancellationSignal cancellationSignal, Executor executor, Consumer<Location> consumer)`；Android 11 上是不带 `LocationRequest` 的那个。

- 回调改成了 `Promise`。
- `CancellationSignal` 改成 `options.signal`（`AbortSignal`）。Java 取消之后不再回调，这里 `Promise` 以 `signal.reason` 拒绝。
- `LocationRequest` 里用得上的两项改成 `options.quality`（Java 的 `QUALITY_HIGH_ACCURACY` 这些整数常量写成名字）和 `options.duration`。
- Java 没有权限时抛 `SecurityException`，这里 `Promise` 以 `NotAllowedError` 拒绝。

## 参见

- [`getLastKnownLocation()`](getlastknownlocation.md)：不定位，拿上一次的位置
- [`requestLocationUpdates()`](requestlocationupdates.md)：持续收位置
- [`AbortController`](../abort-controller.md)
