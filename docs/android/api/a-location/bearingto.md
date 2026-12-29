---
type: reference
native: "android.location.Location#bearingTo"
---

# `ALocation`：`bearingTo()` 方法

**`bearingTo()`** 方法返回从这个位置往另一个点去时，出发那一刻的方向：从正北顺时针量的角度，单位度。

## 语法

```
bearingTo(dest)
```

### 参数

**`dest`**

另一个点：任何带 `latitude`、`longitude`（度）的对象，比如另一个 `ALocation`，或者 `{ latitude: 39.9042, longitude: 116.4074 }`。两个成员都按 `Number()` 转换。

### 返回值

数，单位度，在 -180 到 180 之间。0 是正北，90 是正东，-90 是正西，180 和 -180 都是正南。

- 方向是沿 WGS84 椭球面上最短的路线、在这个位置出发时的方向。走远了方向会变，到达时的方向见 [`ALocation.distanceBetween()`](distancebetween.md) 的 `finalBearing`。
- 范围和 [`bearing`](bearing.md) 属性（0 到 360）不同。要换成 0 到 360，写 `(b + 360) % 360`。
- 结果的精度和 Android 一样是单精度浮点数。
- 只在 JS 里计算，不要权限，不用等页面。
- 在 Pixel 6（Android 17）上验过：从上海（31.2304, 121.4737）到北京（39.9042, 116.4074）的方向在 -20 到 -40 度之间：北偏西。

### 异常

**`TypeError`**

- 一个参数都没传：`Failed to execute 'bearingTo' on 'ALocation': 1 argument required, but only 0 present.`
- `dest` 不是对象：`Failed to execute 'bearingTo' on 'ALocation': expected an object with latitude and longitude, got null`（`got` 后面是传进来的值）
- `latitude` 或 `longitude` 转出来不是有限数：比如 `Failed to execute 'bearingTo' on 'ALocation': latitude must be a finite number, got undefined`

## 示例

### 指向目的地的箭头

```js
const here = new ALocation({ latitude: 31.2304, longitude: 121.4737 });
const target = { latitude: 39.9042, longitude: 116.4074 };
const arrow = new TextView(activity);
arrow.text = '↑';
arrow.rotation = here.bearingTo(target);
console.log(arrow.rotation.toFixed(1));
```

**效果**：`arrow` 转了 -24.1 度，把它放进页面后，箭头指向北偏西 24.1 度；控制台输出 `-24.1`。箭头是按屏幕的上方为北画的，没有考虑手机朝着哪个方向。

## 对应的 Android API

`Location.bearingTo(Location dest)`。Java 的 `dest` 必须是 `Location`，这里任何带 `latitude`、`longitude` 的对象都行。算法和 Java 相同，结果一样。

## 参见

- [`distanceTo()`](distanceto.md)：到那个点的距离
- [`ALocation.distanceBetween()`](distancebetween.md)：到达时的方向
- [`bearing`](bearing.md)：移动的方向
