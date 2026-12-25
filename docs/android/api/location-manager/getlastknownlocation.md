---
type: reference
native: "android.location.LocationManager#getLastKnownLocation"
---

# `LocationManager`：`getLastKnownLocation()` 方法

**`getLastKnownLocation()`** 方法返回某个定位来源上一次定到的位置。它不让系统重新定位，当场就有结果，但位置可能是很久以前的。

## 语法

```
getLastKnownLocation(provider)
```

### 参数

**`provider`**

定位来源的名字，比如 `'gps'`。按 `String()` 转成字符串。必须是这台手机上有的来源（在 [`getProviders()`](getproviders.md) 里）。

### 返回值

一个 [`ALocation`](../a-location.md)，或者 `null`：这个来源还没有定到过位置。

- 位置可能是别的 App 让系统定的，也可能是在这个 App 启动之前定的。用 [`elapsedRealtime`](../a-location/elapsedrealtime.md) 算它有多旧：`performance.now() - location.elapsedRealtime` 是过去的毫秒数。

### 异常

**`TypeError`**

- 一个参数都没传：`Failed to execute 'getLastKnownLocation' on 'LocationManager': 1 argument required, but only 0 present.`
- 名字是空串：`Failed to execute 'getLastKnownLocation' on 'LocationManager': the provider name is empty`
- 这台手机没有这个来源：`Failed to execute 'getLastKnownLocation' on 'LocationManager': there is no provider named "nacre-nothing"; this device has: …`，后面列出这台手机有的来源，用 ` / ` 隔开。

**`DOMException`**

- 没有定位权限，`NotAllowedError`：`getLastKnownLocation: this App does not have the location permission it needs`。错误的 `cause` 是一个 `Error`，`name` 是 `SecurityException`，`message` 是 Android 给的原文。见[权限](../location-manager.md#权限)。

## 示例

### 先用上一次的位置

```js
const manager = application.locationManager;
const last = manager.getLastKnownLocation(LocationManager.GPS_PROVIDER);
if (last !== null && last.elapsedRealtime !== null) {
  const ageSeconds = Math.round((performance.now() - last.elapsedRealtime) / 1000);
  console.log('上一次的位置', last.latitude, last.longitude, ageSeconds + ' 秒前');
} else {
  console.log('还没有位置');
}
```

**效果**：有了定位权限之后，控制台输出上一次的经纬度和它是多少秒以前定的；这个来源还没定到过位置时输出 `还没有位置`。没有权限时这段代码抛 `NotAllowedError`。

## 对应的 Android API

`LocationManager.getLastKnownLocation(String provider)`。Java 没有权限时抛 `SecurityException`，这里是 `NotAllowedError`。这台手机没有的来源名，这里当场抛 `TypeError`。

## 参见

- [`getCurrentLocation()`](getcurrentlocation.md)：要一次新的位置
- [`ALocation`](../a-location.md)
