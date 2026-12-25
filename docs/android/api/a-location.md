---
type: reference
native: android.location.Location
status: partial
---

# `ALocation`

**`ALocation`** 表示一次定位的结果：在哪里（纬度、经度、海拔），有多准，在动的话往哪个方向、多快，以及什么时候定的位。[`LocationManager`](location-manager.md) 的 [`getCurrentLocation()`](location-manager/getcurrentlocation.md)、[`getLastKnownLocation()`](location-manager/getlastknownlocation.md) 和 [`locationchange`](location-manager/locationchange-event.md) 事件给出的位置都是它。

它就是 Android 的 `Location`（`android.location.Location`）。Web 上已经有一个叫 `Location` 的接口，所以在 JS 里名字前面加了 `A`，见[原生类](native-classes.md#类名和成员名)。全局上没有 `Location` 这个名字。

`ALocation` 是一个值：建好之后不能改，对象是冻结的，成员全部只读。要一个不同的位置就新建一个。

位置的定位来源没有给出的量（比如室内定位没有海拔，静止时没有方向），读出来是 `null`。

纬度、经度和方向的单位是度，距离和海拔是米，速度是米每秒，时间是毫秒。

**继承关系**：没有父类。

## 构造函数

[`new ALocation()`](a-location/constructor.md)：用经纬度和其他量建一个位置。用来算两点之间的距离和方向，或者在没有定位时测试代码。

## 静态方法

| 方法 | 说明 |
| --- | --- |
| [`ALocation.distanceBetween()`](a-location/distancebetween.md) | 两点之间的距离，起点和终点上的方向 |

## 实例属性

全部只读，给它们赋值抛 `TypeError`。

在哪里、有多准：

| 属性 | 说明 |
| --- | --- |
| [`latitude`](a-location/latitude.md) <small>只读</small> | 纬度，度 |
| [`longitude`](a-location/longitude.md) <small>只读</small> | 经度，度 |
| [`accuracy`](a-location/accuracy.md) <small>只读</small> | 水平精度，米 |
| [`altitude`](a-location/altitude.md) <small>只读</small> | WGS84 椭球面以上的高度，米 |
| [`verticalAccuracy`](a-location/verticalaccuracy.md) <small>只读</small> | `altitude` 的精度，米 |
| [`mslAltitude`](a-location/mslaltitude.md) <small>只读</small> | 海拔：平均海平面以上的高度，米。Android 14 起 |
| [`mslAltitudeAccuracy`](a-location/mslaltitudeaccuracy.md) <small>只读</small> | `mslAltitude` 的精度，米。Android 14 起 |

在动的话：

| 属性 | 说明 |
| --- | --- |
| [`bearing`](a-location/bearing.md) <small>只读</small> | 移动的方向，从正北顺时针量的度数 |
| [`bearingAccuracy`](a-location/bearingaccuracy.md) <small>只读</small> | `bearing` 的精度，度 |
| [`speed`](a-location/speed.md) <small>只读</small> | 速度，米每秒 |
| [`speedAccuracy`](a-location/speedaccuracy.md) <small>只读</small> | `speed` 的精度，米每秒 |

什么时候、从哪来：

| 属性 | 说明 |
| --- | --- |
| [`time`](a-location/time.md) <small>只读</small> | 定位的时刻，1970 年起的毫秒，和 `Date.now()` 同一个钟 |
| [`elapsedRealtime`](a-location/elapsedrealtime.md) <small>只读</small> | 定位的时刻，毫秒，和 `performance.now()` 同一个钟 |
| [`elapsedRealtimeUncertainty`](a-location/elapsedrealtimeuncertainty.md) <small>只读</small> | `elapsedRealtime` 的误差，毫秒 |
| [`provider`](a-location/provider.md) <small>只读</small> | 哪个定位来源给的，比如 `'gps'` |
| [`isMock`](a-location/ismock.md) <small>只读</small> | 是不是模拟的位置 |

属性在原型上，不在对象自己身上：`Object.keys(location)`、`{ ...location }` 和 `JSON.stringify(location)` 拿不到它们，要直接读。

## 实例方法

| 方法 | 说明 |
| --- | --- |
| [`distanceTo()`](a-location/distanceto.md) | 到另一个点的距离，米 |
| [`bearingTo()`](a-location/bearingto.md) | 往另一个点去的方向，度 |

## 精度

`accuracy`、`verticalAccuracy`、`bearingAccuracy`、`speedAccuracy` 都按 68% 的置信度给：真实的值有 68% 的可能落在测出来的值加减这个数的范围里。比如 `accuracy` 是 10，真实的位置有 68% 的可能在以 (`latitude`, `longitude`) 为圆心、半径 10 米的圆里。数越小越准。

## 示例

### 算两个城市之间的距离

从空白 App 开始。`ALocation` 不要权限，也不用等页面。

```js
const shanghai = new ALocation({ latitude: 31.2304, longitude: 121.4737 });
const beijing = { latitude: 39.9042, longitude: 116.4074 };
console.log('相距', Math.round(shanghai.distanceTo(beijing) / 1000), '公里');
console.log('方向', shanghai.bearingTo(beijing).toFixed(1), '度');
console.log(Object.isFrozen(shanghai), shanghai.accuracy);
```

**效果**：控制台输出三行：`相距 1066 公里`、`方向 -24.1 度`（北偏西 24.1 度），`true null`。

### 显示定到的位置

```js
application.locationManager.getCurrentLocation(LocationManager.GPS_PROVIDER).then((location) => {
  if (location === null) return;
  const parts = [location.latitude.toFixed(5) + ', ' + location.longitude.toFixed(5)];
  if (location.accuracy !== null) parts.push('误差约 ' + Math.round(location.accuracy) + ' 米');
  if (location.speed !== null) parts.push('速度 ' + (location.speed * 3.6).toFixed(1) + ' 公里/小时');
  console.log(parts.join('，'));
});
```

**效果**：有了精确位置的权限之后，控制台输出一行：保留 5 位小数的纬度和经度、误差约多少米；位置带着速度时，后面还有每小时多少公里。

## 对应的 Android API

| Java | JS |
| --- | --- |
| `new Location(provider)`，再调 `setLatitude()` 这些 | `new ALocation({ provider, latitude, … })`，建好之后不能改 |
| `location.getLatitude()`、`getLongitude()`、`getTime()`、`getProvider()` | `location.latitude`、`longitude`、`time`、`provider` |
| `location.hasAltitude()` 和 `getAltitude()`，其余 `hasXxx()` 和 `getXxx()` 一样 | `location.altitude`，没有是 `null` |
| `getAccuracy()` | `accuracy` |
| `getVerticalAccuracyMeters()`、`getBearingAccuracyDegrees()`、`getSpeedAccuracyMetersPerSecond()` | `verticalAccuracy`、`bearingAccuracy`、`speedAccuracy` |
| `getMslAltitudeMeters()`、`getMslAltitudeAccuracyMeters()` | `mslAltitude`、`mslAltitudeAccuracy` |
| `getElapsedRealtimeNanos()`（开机以来的纳秒） | `elapsedRealtime`（毫秒，和 `performance.now()` 同一个钟） |
| `getElapsedRealtimeUncertaintyNanos()`（纳秒） | `elapsedRealtimeUncertainty`（毫秒） |
| `isMock()`；Android 11 上是 `isFromMockProvider()` | `isMock` |
| `location.distanceTo(dest)`、`bearingTo(dest)` | `location.distanceTo(dest)`、`bearingTo(dest)`，`dest` 可以是任何带 `latitude`、`longitude` 的对象 |
| `Location.distanceBetween(startLat, startLng, endLat, endLng, results)` | `ALocation.distanceBetween(start, end)`，返回 `{ distance, initialBearing, finalBearing }` |

## 参见

- [`LocationManager`](location-manager.md)：取位置
- [获取位置](../guides/location.md)
- [`performance.now()`](performance/now.md)：`elapsedRealtime` 用的钟
