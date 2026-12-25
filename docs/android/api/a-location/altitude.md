---
type: reference
native: "android.location.Location#getAltitude"
---

# `ALocation`：`altitude` 属性

**`altitude`** 只读属性是位置在 WGS84 椭球面以上的高度，单位米。WGS84 椭球面是 GPS 用来近似地球形状的一个数学曲面，它和平均海平面不重合，所以这个高度不是海拔。要海拔，读 [`mslAltitude`](mslaltitude.md)。

## 值

数，单位米；或者 `null`：定位来源没有给出。

- 可读：是。
- 可写：否。给它赋值抛 `TypeError`。
- 位置建好之后不变。
- 用 [`new ALocation()`](constructor.md) 建的：是 `init.altitude`，没给是 `null`。

## 示例

```js
const place = new ALocation({ latitude: 31.2304, longitude: 121.4737, altitude: 12.5 });
console.log(place.altitude === null ? '没有高度' : '椭球面以上 ' + place.altitude + ' 米');
```

**结果**：控制台输出 `椭球面以上 12.5 米`。

## 对应的 Android API

`Location.hasAltitude()` 和 `getAltitude()`，合成一个属性，没有是 `null`。

## 参见

- [`verticalAccuracy`](verticalaccuracy.md)：这个高度的精度
- [`mslAltitude`](mslaltitude.md)：海拔
