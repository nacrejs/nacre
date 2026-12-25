---
type: reference
native: "android.location.Location#getSpeed"
---

# `ALocation`：`speed` 属性

**`speed`** 只读属性是手机在地面上移动的速度，单位米每秒。乘以 3.6 是公里每小时。

## 值

数，单位米每秒；或者 `null`：定位来源没有给出。

- 可读：是。
- 可写：否。给它赋值抛 `TypeError`。
- 位置建好之后不变。
- 系统给的位置：0 或更大。
- 用 [`new ALocation()`](constructor.md) 建的：是 `init.speed`，没给是 `null`。构造时不检查范围。

## 示例

```js
const place = new ALocation({ latitude: 31.2304, longitude: 121.4737, speed: 12.5 });
if (place.speed !== null) {
  console.log((place.speed * 3.6).toFixed(1) + ' 公里/小时');
}
```

**结果**：控制台输出 `45.0 公里/小时`。

## 对应的 Android API

`Location.hasSpeed()` 和 `getSpeed()`，合成一个属性，没有是 `null`。

## 参见

- [`speedAccuracy`](speedaccuracy.md)：这个速度的精度
- [`bearing`](bearing.md)：移动的方向
