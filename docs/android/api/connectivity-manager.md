---
type: reference
native: android.net.ConnectivityManager
status: partial
---

# `ConnectivityManager`

**`ConnectivityManager`** 对应系统的网络连接服务，用来读取当前默认网络的传输类型与能力，并在默认网络可用、能力变化、阻塞状态变化或断开时派发事件。入口是 [`application.connectivityManager`](application/connectivitymanager.md)。

**继承关系**：[`EventTarget`](event-target.md) → `ConnectivityManager`

## 构造函数

不能用 `new` 创建。`new ConnectivityManager()` 抛 `TypeError`，请通过 [`application.connectivityManager`](application/connectivitymanager.md) 获取。

## 实例属性

| 属性 | 说明 |
| --- | --- |
| `activeNetworkCapabilities` <small>只读</small> | 当前默认网络的 [`NetworkCapabilities`](network-capabilities.md) 快照；没有可用默认网络时为 `null` |

## 事件

至少有一个事件监听器时，运行时自动向系统调用 `registerDefaultNetworkCallback`；监听器全部移除后自动调用 `unregisterNetworkCallback`。

| 事件 | 事件对象 | 什么时候派发 |
| --- | --- | --- |
| `available` | [`NetworkCallbackEvent`](network-callback-event.md) | 默认网络变为可用（以及刚注册时已有可用默认网络） |
| `lost` | [`NetworkCallbackEvent`](network-callback-event.md) | 当前默认网络丢失 |
| `capabilitieschange` | [`NetworkCapabilitiesEvent`](network-capabilities-event.md) | 默认网络的传输类型、能力或信号强度变化 |
| `blockedstatuschange` | [`NetworkBlockedStatusEvent`](network-blocked-status-event.md) | 默认网络对当前 App 是否被阻塞的状态变化 |

## 权限

运行时库已合并普通权限 `android.permission.ACCESS_NETWORK_STATE`，安装即生效，无需运行时弹窗申请。

## 示例

```js
const cm = application.connectivityManager;
const caps = cm.activeNetworkCapabilities;
console.log(caps?.hasTransport('wifi'), caps?.hasCapability('validated'));

cm.addEventListener('capabilitieschange', (e) => {
  console.log(
    'network',
    e.networkHandle,
    'wifi:', e.networkCapabilities.hasTransport('wifi'),
    'internet:', e.networkCapabilities.hasCapability('internet'),
  );
});
```

## 对应的 Android API

`android.net.ConnectivityManager` 的 `getActiveNetwork()`、`getNetworkCapabilities(Network)` 与 `registerDefaultNetworkCallback(NetworkCallback)`。
