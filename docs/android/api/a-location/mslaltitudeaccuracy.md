---
type: reference
native: "android.location.Location#getMslAltitudeAccuracyMeters"
---

# `ALocation`：`mslAltitudeAccuracy` 属性

**`mslAltitudeAccuracy`** 只读属性是 [`mslAltitude`](mslaltitude.md) 的精度，单位米：真实的海拔有 68% 的可能在 `mslAltitude` 加减这个数的范围里。

> **注意**：从 Android 14 起才有这个属性。Android 13 及更老的系统上 `ALocation` 没有它：`'mslAltitudeAccuracy' in location` 是 `false`，读到 `undefined`。

## 值

数，单位米；或者 `null`：定位来源没有给出。

- 可读：是。
- 可写：否。给它赋值抛 `TypeError`。
- 位置建好之后不变。
- 用 [`new ALocation()`](constructor.md) 建的：是 `init.mslAltitudeAccuracy`，没给是 `null`。

## 示例

```js
const place = new ALocation({ latitude: 31.2304, longitude: 121.4737, mslAltitude: 8, mslAltitudeAccuracy: 2 });
console.log(place.mslAltitudeAccuracy ?? '这台手机的系统没有海拔');
```

**结果**：Android 14 起，控制台输出 `2`；Android 13 及更老的系统上输出 `这台手机的系统没有海拔`。

## 对应的 Android API

`Location.hasMslAltitudeAccuracy()` 和 `getMslAltitudeAccuracyMeters()`，合成一个属性，没有是 `null`。Android 14（API 34）加入。

## 参见

- [`mslAltitude`](mslaltitude.md)
- [精度](../a-location.md#精度)
