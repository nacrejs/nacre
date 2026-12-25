---
type: reference
native: "android.location.Location#getBearingAccuracyDegrees"
---

# `ALocation`：`bearingAccuracy` 属性

**`bearingAccuracy`** 只读属性是 [`bearing`](bearing.md) 的精度，单位度：真实的移动方向有 68% 的可能在 `bearing` 加减这个数的范围里。

## 值

数，单位度；或者 `null`：定位来源没有给出。

- 可读：是。
- 可写：否。给它赋值抛 `TypeError`。
- 位置建好之后不变。
- 用 [`new ALocation()`](constructor.md) 建的：是 `init.bearingAccuracy`，没给是 `null`。

## 示例

```js
const place = new ALocation({ latitude: 31.2304, longitude: 121.4737, bearing: 100, bearingAccuracy: 40 });
const reliable = place.bearing !== null && place.bearingAccuracy !== null && place.bearingAccuracy < 30;
console.log(reliable ? '方向可信' : '方向不可信');
```

**结果**：控制台输出 `方向不可信`。

## 对应的 Android API

`Location.hasBearingAccuracy()` 和 `getBearingAccuracyDegrees()`，合成一个属性，没有是 `null`。

## 参见

- [`bearing`](bearing.md)
- [精度](../a-location.md#精度)
