---
type: reference
native: "android.location.LocationManager#NETWORK_PROVIDER"
---

# `LocationManager.NETWORK_PROVIDER` 静态属性

**`LocationManager.NETWORK_PROVIDER`** 静态属性是按附近的手机基站和 Wi-Fi 定位的那个定位来源的名字：`'network'`。

## 值

字符串 `'network'`。

- 可读：是。
- 可写：否。给它赋值抛 `TypeError`。
- 不会变，没有变化通知。
- 不如 `'gps'` 准，在室内也能定位。
- 手机上有没有这个来源看机型，用 [`getProviders()`](getproviders.md) 查。

## 示例

```js
const manager = application.locationManager;
const hasNetwork = manager.getProviders().includes(LocationManager.NETWORK_PROVIDER);
console.log(hasNetwork ? '能按基站和 Wi-Fi 定位' : '这台手机没有 network 来源');
```

**结果**：控制台按这台手机有没有这个来源输出其中一句。

## 对应的 Android API

`LocationManager.NETWORK_PROVIDER`。

## 参见

- [`LocationManager`](../location-manager.md#定位来源)：几种定位来源
- [`getProviders()`](getproviders.md)
