---
type: reference
native: "android.location.Location#getMslAltitudeMeters"
---

# `ALocation`：`mslAltitude` 属性

**`mslAltitude`** 只读属性是位置的海拔：平均海平面以上的高度，单位米。

> **注意**：从 Android 14 起才有这个属性。Android 13 及更老的系统上 `ALocation` 没有它：`'mslAltitude' in location` 是 `false`，读到 `undefined`。

## 值

数，单位米；或者 `null`：定位来源没有给出。

- 可读：是。
- 可写：否。给它赋值抛 `TypeError`。
- 位置建好之后不变。
- 用 [`new ALocation()`](constructor.md) 建的：是 `init.mslAltitude`，没给是 `null`。
- [`altitude`](altitude.md) 是椭球面以上的高度，不是海拔，两个数一般不相等。

## 示例

```js
application.locationManager.getCurrentLocation(LocationManager.GPS_PROVIDER).then((location) => {
  if (location === null) return;
  if (location.mslAltitude == null) {
    console.log('没有海拔');
    return;
  }
  console.log('海拔', Math.round(location.mslAltitude), '米');
});
```

**效果**：有了精确位置的权限之后，Android 14 起、位置带着海拔时，控制台输出取整后的海拔，`海拔` 后面是米数；没有海拔时（包括 Android 13 及更老的系统）输出 `没有海拔`。

## 对应的 Android API

`Location.hasMslAltitude()` 和 `getMslAltitudeMeters()`，合成一个属性，没有是 `null`。Android 14（API 34）加入。

## 参见

- [`mslAltitudeAccuracy`](mslaltitudeaccuracy.md)：海拔的精度
- [`altitude`](altitude.md)：椭球面以上的高度
