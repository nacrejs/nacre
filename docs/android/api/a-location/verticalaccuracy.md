---
type: reference
native: "android.location.Location#getVerticalAccuracyMeters"
---

# `ALocation`：`verticalAccuracy` 属性

**`verticalAccuracy`** 只读属性是 [`altitude`](altitude.md) 的精度，单位米：真实的高度有 68% 的可能在 `altitude` 加减这个数的范围里。

## 值

数，单位米；或者 `null`：定位来源没有给出。

- 可读：是。
- 可写：否。给它赋值抛 `TypeError`。
- 位置建好之后不变。
- 用 [`new ALocation()`](constructor.md) 建的：是 `init.verticalAccuracy`，没给是 `null`。

## 示例

```js
const place = new ALocation({ latitude: 31.2304, longitude: 121.4737, altitude: 12.5, verticalAccuracy: 3 });
if (place.altitude !== null && place.verticalAccuracy !== null) {
  console.log('高度在 ' + (place.altitude - place.verticalAccuracy) + ' 到 ' + (place.altitude + place.verticalAccuracy) + ' 米之间');
}
```

**结果**：控制台输出 `高度在 9.5 到 15.5 米之间`。

## 对应的 Android API

`Location.hasVerticalAccuracy()` 和 `getVerticalAccuracyMeters()`，合成一个属性，没有是 `null`。

## 参见

- [`altitude`](altitude.md)
- [精度](../a-location.md#精度)
