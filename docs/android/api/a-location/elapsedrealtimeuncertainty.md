---
type: reference
native: "android.location.Location#getElapsedRealtimeUncertaintyNanos"
---

# `ALocation`：`elapsedRealtimeUncertainty` 属性

**`elapsedRealtimeUncertainty`** 只读属性是 [`elapsedRealtime`](elapsedrealtime.md) 的误差，单位毫秒：定位的真实时刻和 `elapsedRealtime` 可能相差多少。

## 值

数，单位毫秒；或者 `null`：定位来源没有给出。

- 可读：是。
- 可写：否。给它赋值抛 `TypeError`。
- 位置建好之后不变。
- 系统给的位置：由定位来源给出，置信度 68%，见[精度](../a-location.md#精度)。
- 用 [`new ALocation()`](constructor.md) 建的：是 `init.elapsedRealtimeUncertainty`，没给是 `null`。

## 示例

```js
const place = new ALocation({ latitude: 31.2304, longitude: 121.4737, elapsedRealtime: 1000, elapsedRealtimeUncertainty: 0.5 });
console.log(place.elapsedRealtimeUncertainty, new ALocation().elapsedRealtimeUncertainty);
```

**结果**：控制台输出 `0.5 null`。

## 对应的 Android API

`Location.hasElapsedRealtimeUncertaintyNanos()` 和 `getElapsedRealtimeUncertaintyNanos()`，合成一个属性，没有是 `null`。Java 给的是纳秒，这里是毫秒。

## 参见

- [`elapsedRealtime`](elapsedrealtime.md)
