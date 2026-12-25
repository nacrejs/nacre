---
type: reference
native: "android.location.LocationListener#onLocationChanged"
---

# `LocationChangeEvent`：`locations` 属性

**`locations`** 属性是这一次送来的位置，[`ALocation`](../a-location.md) 的数组，旧的在前，最后一项是最新的。

## 值

一个冻结的 [`ALocation`](../a-location.md) 数组。

- 只读。给它赋值抛 `TypeError`；数组不能改，往里加东西抛 `TypeError`。
- 一般只有一项。[`requestLocationUpdates()`](../location-manager/requestlocationupdates.md) 的 `maxUpdateDelay` 大于 `interval` 时，系统可以把几个位置攒起来一起送，这时有几项。
- 用 [`new`](constructor.md) 创建时没给，是空数组。

## 示例

### 只要最新的

```js
const manager = application.locationManager;
manager.addEventListener('locationchange', (e) => {
  const newest = e.locations[e.locations.length - 1];
  if (newest === undefined) return;
  console.log('最新', newest.latitude, newest.longitude);
});
```

**效果**：每送来位置，控制台输出最新那个的经纬度。

### 画出走过的路线

```js
/** @type {ALocation[]} */
const track = [];
const manager = application.locationManager;
manager.addEventListener('locationchange', (e) => {
  track.push(...e.locations);
  console.log('一共记了', track.length, '个点');
});
```

**效果**：每送来位置，把这一次的全部位置按先后接到 `track` 后面，控制台输出记下的点数。

## 对应的 Android API

`LocationListener.onLocationChanged(Location location)` 和 `onLocationChanged(List<Location> locations)` 的参数。只有一个位置时也是数组。

## 参见

- [`provider`](provider.md)
- [`ALocation`](../a-location.md)
