---
type: reference
native: "android.location.Location#getSpeedAccuracyMetersPerSecond"
---

# `ALocation`：`speedAccuracy` 属性

**`speedAccuracy`** 只读属性是 [`speed`](speed.md) 的精度，单位米每秒：真实的速度有 68% 的可能在 `speed` 加减这个数的范围里。

## 值

数，单位米每秒；或者 `null`：定位来源没有给出。

- 可读：是。
- 可写：否。给它赋值抛 `TypeError`。
- 位置建好之后不变。
- 用 [`new ALocation()`](constructor.md) 建的：是 `init.speedAccuracy`，没给是 `null`。

## 示例

```js
const place = new ALocation({ latitude: 31.2304, longitude: 121.4737, speed: 12.5, speedAccuracy: 0.5 });
if (place.speed !== null && place.speedAccuracy !== null) {
  console.log(place.speed + ' ± ' + place.speedAccuracy + ' 米/秒');
}
```

**结果**：控制台输出 `12.5 ± 0.5 米/秒`。

## 对应的 Android API

`Location.hasSpeedAccuracy()` 和 `getSpeedAccuracyMetersPerSecond()`，合成一个属性，没有是 `null`。

## 参见

- [`speed`](speed.md)
- [精度](../a-location.md#精度)
