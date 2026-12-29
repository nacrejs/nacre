---
type: reference
native: android.net.Network
---

# `Network`

**`Network`** 表示 Android 系统中的一个网络标识句柄，由 [`ConnectivityManager.activeNetwork`](connectivity-manager.md#实例属性) 或 [`NetworkEvent`](network-event.md) 提供，传给 [`ConnectivityManager.getNetworkCapabilities()`](connectivity-manager.md#实例方法) 查询该网络的能力快照。

**继承关系**：`Network` 不继承其他类。

## 构造函数

不能用 `new` 创建。`new Network()` 抛 `TypeError`。

## 示例

```js
const cm = application.connectivityManager;
const net = cm.activeNetwork;
if (net instanceof Network) {
  const caps = cm.getNetworkCapabilities(net);
  console.log(caps?.hasCapability('internet'));
}
```

## 对应的 Android API

`android.net.Network`。

## 参见

- [`ConnectivityManager`](connectivity-manager.md)
- [`NetworkCapabilities`](network-capabilities.md)
- [`NetworkEvent`](network-event.md)
