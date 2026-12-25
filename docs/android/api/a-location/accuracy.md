---
type: reference
native: "android.location.Location#getAccuracy"
---

# `ALocation`：`accuracy` 属性

**`accuracy`** 只读属性是位置的水平精度，单位米：真实的位置有 68% 的可能在以 ([`latitude`](latitude.md), [`longitude`](longitude.md)) 为圆心、半径为这个数的圆里。数越小越准。

## 值

数，单位米；或者 `null`：定位来源没有给出。

- 可读：是。
- 可写：否。给它赋值抛 `TypeError`。
- 位置建好之后不变。
- 系统给的位置：数值取决于定位来源和环境。
- 用 [`new ALocation()`](constructor.md) 建的：是 `init.accuracy`，没给是 `null`。

## 示例

### 精度不够时等下一个位置

```js
const manager = application.locationManager;
manager.addEventListener('locationchange', (e) => {
  const location = e.locations[e.locations.length - 1];
  if (location.accuracy === null || location.accuracy > 50) {
    console.log('还不够准，再等等');
    return;
  }
  console.log('够准了', location.latitude, location.longitude);
  manager.removeUpdates(e.provider);
});
manager.requestLocationUpdates(LocationManager.GPS_PROVIDER, { interval: 1000 });
```

**效果**：有了精确位置的权限之后，误差在 50 米以内的位置送来时输出 `够准了` 和经纬度，然后停止收位置；之前的位置每个输出一次 `还不够准，再等等`。

## 对应的 Android API

`Location.hasAccuracy()` 和 `getAccuracy()`，合成一个属性，没有是 `null`。

## 参见

- [精度](../a-location.md#精度)：几个精度量的含义
- [`verticalAccuracy`](verticalaccuracy.md)：高度的精度
