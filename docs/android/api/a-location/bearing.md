---
type: reference
native: "android.location.Location#getBearing"
---

# `ALocation`：`bearing` 属性

**`bearing`** 只读属性是手机移动的方向：从正北顺时针量到移动方向的角度，单位度。正北是 0，正东是 90，正南是 180，正西是 270。它是移动的方向，不是手机朝着的方向。

## 值

数，单位度；或者 `null`：定位来源没有给出，比如没在移动。

- 可读：是。
- 可写：否。给它赋值抛 `TypeError`。
- 位置建好之后不变。
- 系统给的位置：在 0 到 360 之间（不含 360）。
- 用 [`new ALocation()`](constructor.md) 建的：是 `init.bearing`，没给是 `null`。构造时不检查范围。
- [`bearingTo()`](bearingto.md) 算出的方向在 -180 到 180 之间，和它的范围不同。

## 示例

```js
const DIRECTIONS = ['北', '东北', '东', '东南', '南', '西南', '西', '西北'];
const place = new ALocation({ latitude: 31.2304, longitude: 121.4737, bearing: 100 });
if (place.bearing !== null) {
  console.log('往' + DIRECTIONS[Math.round(place.bearing / 45) % 8] + '走');
}
```

**结果**：控制台输出 `往东走`。

## 对应的 Android API

`Location.hasBearing()` 和 `getBearing()`，合成一个属性，没有是 `null`。

## 参见

- [`bearingAccuracy`](bearingaccuracy.md)：这个方向的精度
- [`speed`](speed.md)：移动的速度
- [`bearingTo()`](bearingto.md)：往另一个点去的方向
